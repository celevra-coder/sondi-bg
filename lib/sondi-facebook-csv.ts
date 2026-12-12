import {
  validDate,
  parseMoney,
  parseCount
} from "./sondi-traffic-management-policy";

export const CSV_LIMIT=400000;

export type FacebookDailyRow={
  day:string;
  campaign_name:string;
  spend_cents:number;
  reported_landing_views:number|null;
  reported_link_clicks:number|null;
  reported_impressions:number|null;
};

const aliases={
  start:["Начало на докладването","Reporting starts"],
  end:["Край на докладването","Reporting ends"],
  name:["Име на кампания","Campaign name"],
  spend:["Изразходвана сума (EUR)","Amount spent (EUR)"],
  landings:[
    "Преглеждания на целева страница",
    "Landing page views"
  ],
  clicks:[
    "Щраквания върху връзка",
    "Link clicks"
  ],
  impressions:["Импресии","Impressions"]
};

function csvRecords(input:string):string[][]{

  if(typeof input!=="string" ||
     new TextEncoder().encode(input).length>CSV_LIMIT){
    throw new Error("CSV_FILE_TOO_LARGE");
  }

  const text=input.replace(/^\uFEFF/,"");

  if(text.includes("\0") || text.includes("\uFFFD")){
    throw new Error("CSV_ENCODING_INVALID");
  }

  const rows:string[][]=[];
  let row:string[]=[];
  let field="";
  let quoted=false;
  let closed=false;

  function cell(){
    row.push(field);
    field="";
    closed=false;
  }

  function record(){

    cell();

    if(row.some(value=>value.trim()!=="")){
      rows.push(row);
    }

    row=[];

    if(rows.length>5001){
      throw new Error("CSV_TOO_MANY_ROWS");
    }
  }

  for(let i=0;i<text.length;i++){

    const ch=text[i];

    if(quoted){

      if(ch==='"'){

        if(text[i+1]==='"'){
          field+='"';
          i++;
        }else{
          quoted=false;
          closed=true;
        }

      }else{
        field+=ch;
      }

      continue;
    }

    if(closed && ![",","\r","\n"].includes(ch)){
      throw new Error("CSV_INVALID_QUOTE");
    }

    if(ch==='"'){

      if(field.length!==0 || closed){
        throw new Error("CSV_INVALID_QUOTE");
      }

      quoted=true;

    }else if(ch===","){

      cell();

    }else if(ch==="\r" || ch==="\n"){

      if(ch==="\r" && text[i+1]==="\n")i++;

      record();

    }else{

      field+=ch;
    }
  }

  if(quoted){
    throw new Error("CSV_UNCLOSED_QUOTE");
  }

  if(row.length || field.length || closed){
    record();
  }

  return rows;
}

export function parseFacebookCsv(
  text:string
):FacebookDailyRow[]{

  const records=csvRecords(text);

  if(records.length<2){
    throw new Error("CSV_EMPTY");
  }

  const header=records[0].map(value=>value.trim());

  const columns={} as Record<keyof typeof aliases,number>;

  for(const key of Object.keys(aliases) as
    (keyof typeof aliases)[]){

    const found=header.flatMap((name,index)=>
      aliases[key].includes(name)?[index]:[]
    );

    if(found.length!==1){
      throw new Error("CSV_REQUIRED_COLUMN_"+key);
    }

    columns[key]=found[0];
  }

  const seen=new Set<string>();

  return records.slice(1).map(row=>{

    if(row.length!==header.length){
      throw new Error("CSV_COLUMN_COUNT");
    }

    const read=(key:keyof typeof aliases)=>
      row[columns[key]].trim();

    const day=read("start");
    const end=read("end");
    const name=read("name");

    if(!validDate(day) || day!==end){
      throw new Error("CSV_DAILY_BREAKDOWN_REQUIRED");
    }

    if(!name || name.length>500){
      throw new Error("CSV_CAMPAIGN_INVALID");
    }

    const id=JSON.stringify([name,day]);

    if(seen.has(id)){
      throw new Error("CSV_DUPLICATE_CAMPAIGN_DAY");
    }

    seen.add(id);

    const spend=parseMoney(read("spend"));
    const landings=parseCount(read("landings"));
    const clicks=parseCount(read("clicks"));
    const impressions=parseCount(read("impressions"));

    if(spend===null ||
       landings===undefined ||
       clicks===undefined ||
       impressions===undefined){
      throw new Error("CSV_INVALID_NUMERIC_VALUE");
    }

    return {
      day,
      campaign_name:name,
      spend_cents:spend,
      reported_landing_views:landings,
      reported_link_clicks:clicks,
      reported_impressions:impressions
    };
  });
}

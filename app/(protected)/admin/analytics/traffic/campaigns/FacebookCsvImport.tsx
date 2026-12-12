"use client";

import {useState} from "react";
import {useFormStatus} from "react-dom";

import {
  CSV_LIMIT,
  parseFacebookCsv,
  type FacebookDailyRow
} from "@/lib/sondi-facebook-csv";

import {importFacebookCsv} from "./actions";

type Campaign={
  campaign_key:string;
  campaign_name:string;
  source:string;
  active:boolean;
};

const inputClass=
  "w-full rounded-xl border border-[#d9e7e9] bg-white p-3";

function SubmitButton({enabled}:{enabled:boolean}){

  const {pending}=useFormStatus();

  return (
    <button
      type="submit"
      disabled={!enabled||pending}
      className="rounded-xl bg-[#177f98] px-5 py-3 font-bold text-white disabled:opacity-50"
    >
      {pending
        ?"Импортиране..."
        :"Потвърди импорта"}
    </button>
  );
}

export default function FacebookCsvImport({
  campaigns
}:{
  campaigns:Campaign[]
}){

  const [text,setText]=useState("");
  const [rows,setRows]=useState<FacebookDailyRow[]>([]);
  const [selected,setSelected]=useState("");
  const [target,setTarget]=useState("");
  const [confirmed,setConfirmed]=useState(false);
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(false);

  const eligible=campaigns.filter(c=>
    ["facebook","instagram"].includes(c.source)
  );

  const names=[...new Set(
    rows.map(row=>row.campaign_name)
  )].sort();

  const preview=rows.filter(
    row=>row.campaign_name===selected
  ).sort((a,b)=>a.day.localeCompare(b.day));

  const spend=preview.reduce(
    (sum,row)=>sum+row.spend_cents,0
  );

  const landings=preview.every(
    row=>row.reported_landing_views!==null
  )?preview.reduce(
    (sum,row)=>sum+(row.reported_landing_views??0),0
  ):null;

  async function load(file:File|undefined){

    setText("");
    setRows([]);
    setSelected("");
    setTarget("");
    setConfirmed(false);
    setError("");

    if(!file)return;

    if(file.size>CSV_LIMIT){

      setError("Файлът е прекалено голям. Максимум 400 KB.");
      return;
    }

    setLoading(true);

    try{

      const raw=await file.text();

      const parsed=parseFacebookCsv(raw);

      setText(raw);
      setRows(parsed);

    }catch{

      setError(
        "Невалиден CSV. Използвайте дневна разбивка по кампании и отчет в EUR, с необходимите колони."
      );

    }finally{

      setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[#d9e7e9] bg-white p-6">

      <h2 className="text-xl font-bold text-[#14596a]">
        Импорт на CSV от Facebook
      </h2>

      <p className="mt-2 text-sm text-[#60757b]">
        Качете оригинален отчет от Ads Manager с разбивка
        по дни и кампании. Поддържат се български и английски
        заглавия на необходимите колони и валута EUR.
      </p>

      <input
        type="file"
        accept=".csv,text/csv"
        disabled={loading}
        className={inputClass+" mt-5"}
        onChange={event=>{
          void load(event.target.files?.[0]);
        }}
      />

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-red-800">
          {error}
        </p>
      )}

      {rows.length>0 && (

        <form action={importFacebookCsv}
          className="mt-5 space-y-4">

          <input type="hidden"
            name="csv_text" value={text}/>

          <label className="block space-y-2 text-sm">

            <span>Кампания от Facebook файла</span>

            <select
              name="source_campaign"
              required
              value={selected}
              className={inputClass}
              onChange={event=>{
                setSelected(event.target.value);
                setConfirmed(false);
              }}
            >

              <option value="">
                Изберете кампания
              </option>

              {names.map(name=>(
                <option key={name} value={name}>
                  {name}
                </option>
              ))}

            </select>

          </label>

          <label className="block space-y-2 text-sm">

            <span>Съответстваща кампания в SONDI.BG</span>

            <select
              name="campaign_key"
              required
              value={target}
              className={inputClass}
              onChange={event=>{
                setTarget(event.target.value);
                setConfirmed(false);
              }}
            >

              <option value="">
                Изберете кампания
              </option>

              {eligible.map(c=>(
                <option key={c.campaign_key}
                  value={c.campaign_key}>
                  {c.campaign_name}
                </option>
              ))}

            </select>

          </label>

          {preview.length>0 && (

            <>

              <div className="grid gap-3 sm:grid-cols-3">

                {[
                  ["Дневни отчети",preview.length],
                  ["Разход",(spend/100).toFixed(2)+" EUR"],
                  ["Зареждания",landings??"Няма пълни данни"]
                ].map(([label,value])=>(
                  <div key={label}
                    className="rounded-xl bg-[#edf6f7] p-4">
                    <p className="text-xs">{label}</p>
                    <strong className="mt-2 block text-xl">
                      {value}
                    </strong>
                  </div>
                ))}

              </div>

              <div className="max-h-96 overflow-auto">

                <table className="w-full min-w-[650px] text-sm">

                  <thead className="bg-[#e5f2f4]">
                    <tr>
                      {[
                        "Дата","Разход EUR","Зареждания",
                        "Кликове","Импресии"
                      ].map(label=>(
                        <th key={label} className="p-3 text-left">
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {preview.map(row=>(
                      <tr key={row.day} className="border-b">
                        <td className="p-3">{row.day}</td>
                        <td className="p-3">
                          {(row.spend_cents/100).toFixed(2)}
                        </td>
                        <td className="p-3">
                          {row.reported_landing_views??"—"}
                        </td>
                        <td className="p-3">
                          {row.reported_link_clicks??"—"}
                        </td>
                        <td className="p-3">
                          {row.reported_impressions??"—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>

                </table>

              </div>

              <p className="text-xs text-[#60757b]">
                Съществуващите отчети за избраната кампания
                и същите дати ще бъдат заменени. Проверете
                дали файлът съдържа актуални и пълни данни.
                Часовата зона на рекламния акаунт трябва
                да съответства на Europe/Sofia.
              </p>

              <label className="flex items-start gap-3 text-sm">

                <input
                  type="checkbox"
                  name="confirm"
                  value="yes"
                  required
                  checked={confirmed}
                  onChange={event=>{
                    setConfirmed(event.target.checked);
                  }}
                />

                <span>
                  Потвърждавам съответствието на кампаниите,
                  часовата зона и замяната на дневните отчети.
                </span>

              </label>

              <SubmitButton enabled={
                !!selected &&
                !!target &&
                confirmed &&
                preview.length<=366
              }/>

            </>

          )}

        </form>

      )}

    </section>
  );
}

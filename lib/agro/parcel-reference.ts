export type AgroParcelSelection = {
  cadnum?: string | null;
  feature_id?: number | null;
  geometry_source?: string;
  is_cadastral_parcel?: boolean;
  campaign?: number;
};

export function validAgroReference(value:string):boolean {
  return /^(?:[0-9]{5}(?:\.[0-9]{1,10}){2}|AGRO2025_[1-9][0-9]{0,9})$/.test(value);
}

export function agroReference(
  parcel:AgroParcelSelection | null | undefined
):string {
  if(!parcel) return "";

  if(parcel.geometry_source==="USER_DRAWN") return "";

  if(parcel.geometry_source==="AGRICULTURAL_CAMPAIGN_2025"){
    const id=parcel.feature_id;

    if(
      typeof id!=="number" ||
      !Number.isSafeInteger(id) ||
      id<1 ||
      id>9999999999 ||
      (parcel.campaign!=null && Number(parcel.campaign)!==2025)
    ) return "";

    return "AGRO2025_"+String(id);
  }

  if(parcel.is_cadastral_parcel===false) return "";

  const value=parcel.cadnum?.trim()??"";

  return /^[0-9]{5}(?:\.[0-9]{1,10}){2}$/.test(value)
    ? value
    : "";
}

export function agroReferenceLabel(value:string):string {
  if(/^AGRO2025_[1-9][0-9]{0,9}$/.test(value)){
    return "Земеделска площ "+value.slice("AGRO2025_".length);
  }

  return value;
}

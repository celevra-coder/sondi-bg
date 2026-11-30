import "server-only";

import {
  resolveMineralFacilityLegalContext
} from "./mineral-facility-legal-context";

import {
  getMineralLegalDepositById
} from "./mineral-water-legal";

// SONDI_LUNA_ADMINISTRATIVE_MODELS_V1
// Extracted from existing SONDI.BG legal infrastructure.
// These models are procedural guidance, not verified current law.
// Original sources remain unchanged.
// Wizard SHA256: a864c1f3ec5acb8524261cd43843ca48412457793532b3a106a2220447e727c9
// Route SHA256: 0856c6c2d987c461a664c8c07182d472363fa8fa6f19fa61de73c161c097017d


export type MineralOfficialLink = {
  label: string;
  url: string;
  kind:
    | "register"
    | "procedure"
    | "official-act";
};

export type MineralFacilityProcedureModel = {
  authorityName: string;
  serviceTitle: string;
  requiredDocuments: string[];
  procedureSteps: string[];
  officialLinks: MineralOfficialLink[];
  note: string | null;
};

export function getMineralFacilityProcedureModel(args: {
  managementStatus: string | null;
  municipality: string | null;
  delegatedMunicipality: string | null;
  managingAuthority: string | null;
  ownershipStatus: string | null;
}): MineralFacilityProcedureModel {
  const {
    managementStatus,
    municipality,
    delegatedMunicipality,
    managingAuthority,
    ownershipStatus,
  } = args;

  const service2004Url =
    "https://iisda.government.bg/adm_services/services/service/2004";

  const egov2004Url =
    "https://www.identity.egov.bg/wps/portal/egov/dostavchitsi%20na%20uslugi/obshtinski%20administratsii/unificirani%20uslugi/2004?cP=1&q=2004";

  const moewFormsUrl =
    "https://www.moew.government.bg/bg/vodi/administrativni-uslugi/obrazci-na-zayavleniya-za-izdavane-na-razreshitelni/";

  const mineralRegistersUrl =
    "https://www.moew.government.bg/bg/vodi-mineralni-vodi-registri-mineralni-vodi/";

  const unresolved: MineralFacilityProcedureModel = {
    authorityName:
      "Компетентният орган още не е установен с достатъчна конкретност",

    serviceTitle:
      "Първо трябва да се установи точният режим",

    requiredDocuments: [],

    procedureSteps: [
      "Потвърдете правния режим на конкретното съоръжение.",
      "Установете компетентния орган.",
      "След това използвайте официалната процедура и образец за този режим.",
    ],

    officialLinks: [
      {
        label:
          "МОСВ — официални образци на заявления по Закона за водите",
        url: moewFormsUrl,
        kind: "procedure",
      },
      {
        label:
          "МОСВ — регистри за минерални води",
        url: mineralRegistersUrl,
        kind: "register",
      },
    ],

    note:
      "Не трябва да се избира заявление, преди да е потвърден режимът на конкретното съоръжение.",
  };

  if (
    !managementStatus ||
    managementStatus === "TO_RESEARCH" ||
    managementStatus === "MIXED_LEGAL_REGIME" ||
    managementStatus === "SECTION_DEPENDENT"
  ) {
    return unresolved;
  }

  if (managementStatus === "MUNICIPAL") {
    if (!municipality) {
      return {
        ...unresolved,

        serviceTitle:
          "Общинският режим е установен, но компетентната община не е потвърдена",

        procedureSteps: [
          "Установете коя точно община е компетентна за конкретното съоръжение.",
          "Потвърдете връзката между съоръжението и общината от официален източник.",
          "След потвърждаване на органа може да бъде определена точната процедура, заявление и комплект документи.",
        ],

        officialLinks: [
          {
            label:
              "МОСВ — регистри за минерални води",
            url: mineralRegistersUrl,
            kind: "register",
          },
        ],

        note:
          "Не се показват Услуга 2004, общинско заявление или Приложение № 29, докато конкретната компетентна община не бъде потвърдена.",
      };
    }

    const authority =
      municipality
        ? `Община ${municipality}`
        : "Компетентната община";

    return {
      authorityName: authority,

      serviceTitle:
        "Услуга 2004 — разрешително за водовземане от минерални води",

      requiredDocuments: [
        "Заявление за издаване на разрешително за водовземане.",
        ownershipStatus === "PUBLIC_MUNICIPAL"
          ? "За минерална вода — публична общинска собственост: използва се приложимият общински образец по Закона за водите, включително Приложение № 29, когато е приложимо."
          : "Използва се образецът, приложим към установения вид собственост и конкретното съоръжение.",
        "Приложенията, изискани в официалния образец според целта и заявеното количество.",
        "Документ за представителна власт, когато заявлението се подава чрез представител.",
      ],

      procedureSteps: [
        "Определете целта, за която ще ползвате минералната вода.",
        "Определете необходимото количество или дебит.",
        "Проверете има ли действащо право върху конкретното съоръжение и кой е титулярът.",
        "Проверете има ли свободен експлоатационен ресурс за исканото количество.",
        "Попълнете официалния образец.",
        `Подайте документите пред ${authority}.`,
        "Започнете ползването само след възникване на валидно правно основание.",
      ],

      officialLinks: [
        {
          label:
            "Услуга 2004 — административен регистър",
          url: service2004Url,
          kind: "procedure",
        },
        {
          label:
            "Електронна услуга 2004 — eGov",
          url: egov2004Url,
          kind: "procedure",
        },
        {
          label:
            "МОСВ — образци на заявления за минерални води",
          url: moewFormsUrl,
          kind: "official-act",
        },
        {
          label:
            "МОСВ — регистри за минерални води и разрешителни",
          url: mineralRegistersUrl,
          kind: "register",
        },
      ],

      note:
        "Точният комплект приложения зависи от целта, количеството, вида на съоръжението и официалния образец.",
    };
  }

  if (
    managementStatus ===
    "DELEGATED_TO_MUNICIPALITY"
  ) {
    if (!delegatedMunicipality) {
      return {
        ...unresolved,

        serviceTitle:
          "Режимът е предоставен на община, но конкретната община не е потвърдена",

        procedureSteps: [
          "Установете на коя точно община е предоставено управлението.",
          "Потвърдете, че конкретното съоръжение попада в обхвата на предоставянето.",
          "След това използвайте процедурата и образеца за потвърдената община.",
        ],

        officialLinks: [
          {
            label:
              "МОСВ — регистри за минерални води",
            url: mineralRegistersUrl,
            kind: "register",
          },
        ],

        note:
          "Не се показват Услуга 2004 или Приложение № 28, докато конкретната община не бъде потвърдена.",
      };
    }

    const authority =
      delegatedMunicipality
        ? `Община ${delegatedMunicipality}`
        : "Общината, на която е предоставено управлението";

    return {
      authorityName: authority,

      serviceTitle:
        "Услуга 2004 — разрешително за водовземане от предоставено на община находище",

      requiredDocuments: [
        "Заявление за издаване на разрешително за водовземане.",
        "За предоставена на община минерална вода — изключителна държавна собственост, чрез съществуващо съоръжение: Приложение № 28, когато е приложимо.",
        "Приложенията, изискани в официалния образец според целта и количеството.",
        "Документ за представителна власт, когато е приложимо.",
      ],

      procedureSteps: [
        "Потвърдете, че конкретното съоръжение е включено в предоставеното на общината управление.",
        "Определете целта и необходимото количество.",
        "Попълнете приложимия официален образец.",
        `Подайте документите пред ${authority}.`,
        "Компетентният орган проверява ресурса, съществуващите права и допустимостта.",
        "Започнете ползването само след издаване на необходимото разрешително или друго валидно правно основание.",
      ],

      officialLinks: [
        {
          label:
            "Услуга 2004 — административен регистър",
          url: service2004Url,
          kind: "procedure",
        },
        {
          label:
            "Електронна услуга 2004 — eGov",
          url: egov2004Url,
          kind: "procedure",
        },
        {
          label:
            "МОСВ — образци за минерални води, включително Приложение № 28",
          url: moewFormsUrl,
          kind: "official-act",
        },
        {
          label:
            "МОСВ — регистри за минерални води и разрешителни",
          url: mineralRegistersUrl,
          kind: "register",
        },
      ],

      note:
        "Конкретният акт за предоставяне на находището или участъка трябва да бъде съобразен при процедурата.",
    };
  }

  if (
    managementStatus ===
    "STATE_BASIN_DIRECTORATE_MANAGED"
  ) {
    if (!managingAuthority) {
      return {
        ...unresolved,

        serviceTitle:
          "Държавният режим е установен, но компетентната басейнова дирекция не е потвърдена",

        procedureSteps: [
          "Установете коя басейнова дирекция е компетентна за конкретното съоръжение.",
          "Потвърдете компетентността от официалните данни за находището и съоръжението.",
          "След това използвайте приложимия образец и процедура.",
        ],

        officialLinks: [
          {
            label:
              "МОСВ — регистри за минерални води",
            url: mineralRegistersUrl,
            kind: "register",
          },
        ],

        note:
          "Не се показва конкретно заявление пред басейнова дирекция, докато компетентният орган не бъде потвърден.",
      };
    }

    const authority =
      managingAuthority ||
      "Компетентната басейнова дирекция";

    return {
      authorityName: authority,

      serviceTitle:
        "Разрешително за водовземане от минерална вода — държавно управление",

      requiredDocuments: [
        "Заявление за издаване на разрешително за водовземане.",
        "За минерална вода — изключителна държавна собственост: Приложение № 16, когато е приложимо.",
        "Приложенията, посочени в официалния образец според целта, количеството и съоръжението.",
        "Документ за представителна власт, когато е приложимо.",
      ],

      procedureSteps: [
        "Определете целта и необходимото количество.",
        "Попълнете приложимия официален образец.",
        "Приложете изисканите документи.",
        `Подайте заявлението пред ${authority}.`,
        "Басейновата дирекция проверява ресурса, съществуващите права и допустимостта.",
        "Започнете ползването само след издаване на приложимото разрешително.",
      ],

      officialLinks: [
        {
          label:
            "МОСВ — образци на заявления за минерални води, включително Приложение № 16",
          url: moewFormsUrl,
          kind: "official-act",
        },
        {
          label:
            "МОСВ — регистри на разрешителните и минералните води",
          url: mineralRegistersUrl,
          kind: "register",
        },
      ],

      note: null,
    };
  }

  return unresolved;
}

export type NewMineralFacilityProcedureModel = {
  resolved: boolean;
  authorityName: string;
  applicantText: string;
  procedureSteps: string[];
  preparationItems: string[];
  officialLinks: MineralOfficialLink[];
  note: string | null;
};

export function getNewMineralFacilityProcedureModel(args: {
  managementStatus: string | null;
  municipality: string | null;
  delegatedMunicipality: string | null;
  managingAuthority: string | null;
}): NewMineralFacilityProcedureModel {
  const {
    managementStatus,
    municipality,
    delegatedMunicipality,
    managingAuthority,
  } = args;

  const moewFormsUrl =
    "https://www.moew.government.bg/bg/vodi/administrativni-uslugi/obrazci-na-zayavleniya-za-izdavane-na-razreshitelni/";

  const mineralRegistersUrl =
    "https://www.moew.government.bg/bg/vodi-mineralni-vodi-registri-mineralni-vodi/";

  const unresolved = (
    note: string
  ): NewMineralFacilityProcedureModel => ({
    resolved: false,

    authorityName:
      "Компетентният орган още не е установен с достатъчна конкретност",

    applicantText:
      "Допустимият заявител не се определя, докато приложимият режим и компетентният орган не бъдат установени.",

    procedureSteps: [],

    preparationItems: [],

    officialLinks: [
      {
        label:
          "МОСВ — официални образци на заявления по Закона за водите",
        url: moewFormsUrl,
        kind: "procedure",
      },
      {
        label:
          "МОСВ — регистри за минерални води",
        url: mineralRegistersUrl,
        kind: "register",
      },
    ],

    note,
  });

  if (
    !managementStatus ||
    managementStatus === "TO_RESEARCH" ||
    managementStatus === "MIXED_LEGAL_REGIME" ||
    managementStatus === "SECTION_DEPENDENT"
  ) {
    return unresolved(
      "Преди да бъде показана процедура за нов сондаж, трябва да бъде установен точният приложим правен режим."
    );
  }

  if (
    managementStatus ===
    "STATE_BASIN_DIRECTORATE_MANAGED"
  ) {
    if (!managingAuthority) {
      return unresolved(
        "Държавният режим е установен, но конкретната компетентна басейнова дирекция не е потвърдена."
      );
    }

    return {
      resolved: true,

      authorityName:
        managingAuthority,

      applicantText:
        "По общия разрешителен ред при държавно управление заявители могат да бъдат юридически лица и еднолични търговци. Специалната възможност физическо лице да бъде заявител при определени минерални води, предоставени на община, не следва автоматично да се прилага към този режим.",

      procedureSteps: [
        "Представете точната координата и намерението за изграждане на ново минерално водовземно съоръжение пред компетентния орган.",
        "Проверете дали на избраната точка и в рамките на конкретното находище може да бъде започната процедура за ново съоръжение.",
        "Определете целта на бъдещото водовземане и необходимото количество или дебит.",
        "Проверете утвърдения и свободния експлоатационен ресурс на находището.",
        "Установете кой точно разрешителен ред и кой официален образец са приложими за новото съоръжение.",
        "Подгответе и подайте изисканите документи пред компетентния орган.",
        "Не започвайте изграждане или водовземане само въз основа на тази автоматична проверка — необходимо е приложимото административно основание.",
      ],

      preparationItems: [
        "Координати на планираното съоръжение.",
        "Данни за имота.",
        "Цел на бъдещото използване на минералната вода.",
        "Необходимо количество или дебит.",
        "Налични хидрогеоложки и проектни данни.",
        "Допълнителните документи, които компетентният орган изиска за конкретната процедура.",
      ],

      officialLinks: [
        {
          label:
            "МОСВ — официални образци на заявления по Закона за водите",
          url: moewFormsUrl,
          kind: "procedure",
        },
        {
          label:
            "МОСВ — регистри за минерални води и разрешителни",
          url: mineralRegistersUrl,
          kind: "register",
        },
      ],

      note:
        "Не се приема автоматично, че образецът за водовземане чрез съществуващо съоръжение е приложим и за изграждане на нов сондаж.",
    };
  }

  if (
    managementStatus ===
    "DELEGATED_TO_MUNICIPALITY"
  ) {
    if (!delegatedMunicipality) {
      return unresolved(
        "Установено е предоставяне на община, но конкретната община не е потвърдена."
      );
    }

    const authority =
      `Община ${delegatedMunicipality}`;

    return {
      resolved: true,

      authorityName:
        authority,

      applicantText:
        "При минерална вода — изключителна държавна собственост, предоставена за управление и ползване на община, заявители могат да бъдат юридически лица и еднолични търговци, а специалният режим допуска и физически лица. Това не дава автоматично право за изграждане на нов сондаж или за водовземане.",

      procedureSteps: [
        `Представете точната координата и намерението за ново съоръжение пред ${authority}.`,
        "Проверете дали действащият акт за предоставяне на находището обхваща компетентността на общината за планираното ново съоръжение.",
        "Потвърдете дали избраната точка може да бъде включена в приложимия режим на находището.",
        "Определете целта на бъдещото водовземане и необходимото количество.",
        "Проверете свободния експлоатационен ресурс и съществуващите права.",
        "Получете потвърждение кой точен административен ред и официален образец се прилагат за новото съоръжение.",
        "Подайте изисканите документи и не започвайте изграждане или водовземане преди необходимото административно основание.",
      ],

      preparationItems: [
        "Координати на планирания сондаж.",
        "Данни за имота.",
        "Предназначение на минералната вода.",
        "Необходимо количество или дебит.",
        "Налични хидрогеоложки и проектни данни.",
        "Документите, изискани от компетентната община и останалите компетентни органи.",
      ],

      officialLinks: [
        {
          label:
            "МОСВ — официални образци на заявления по Закона за водите",
          url: moewFormsUrl,
          kind: "procedure",
        },
        {
          label:
            "МОСВ — регистри за минерални води",
          url: mineralRegistersUrl,
          kind: "register",
        },
      ],

      note:
        "Не се показва автоматично Приложение № 28 като заявление за новия сондаж, защото наличният модел за него е свързан с водовземане чрез съществуващо съоръжение.",
    };
  }

  if (
    managementStatus === "MUNICIPAL"
  ) {
    if (!municipality) {
      return unresolved(
        "Общинският режим е установен, но конкретната компетентна община не може да бъде потвърдена от наличните данни."
      );
    }

    const authority =
      `Община ${municipality}`;

    return {
      resolved: true,

      authorityName:
        authority,

      applicantText:
        "При общински режим не трябва автоматично да се приема, че физическо лице е допустим заявител само защото находището е под общинско управление. Допустимостта се проверява по конкретния приложим режим.",

      procedureSteps: [
        `Представете точната координата и намерението за ново съоръжение пред ${authority}.`,
        "Проверете местния правен режим на находището и приложимите общински решения или наредби.",
        "Потвърдете дали е допустимо изграждане на ново водовземно съоръжение на избраната точка.",
        "Определете целта и необходимото количество минерална вода.",
        "Проверете наличния експлоатационен ресурс и съществуващите права.",
        "Установете точния административен ред и официалния образец.",
        "Подайте изисканите документи и не започвайте изграждане или водовземане преди възникване на необходимото правно основание.",
      ],

      preparationItems: [
        "Координати на планираното съоръжение.",
        "Данни за имота.",
        "Цел на бъдещото използване.",
        "Необходимо количество или дебит.",
        "Налични хидрогеоложки и проектни данни.",
        "Документите, които компетентните органи изискат.",
      ],

      officialLinks: [
        {
          label:
            "МОСВ — официални образци на заявления по Закона за водите",
          url: moewFormsUrl,
          kind: "procedure",
        },
        {
          label:
            "МОСВ — регистри за минерални води",
          url: mineralRegistersUrl,
          kind: "register",
        },
      ],

      note:
        "Не се показват автоматично Услуга 2004 или Приложение № 29 като окончателна процедура за изграждане на нов сондаж.",
    };
  }

  return unresolved(
    "Текущият правен запис не е достатъчен за определяне на процедура за ново минерално съоръжение."
  );
}

const BASIN_FORM_CATALOGUE = {
  BG1: {
    directorate: "danube",
    name: "\u0411\u0430\u0441\u0435\u0439\u043d\u043e\u0432\u0430 \u0434\u0438\u0440\u0435\u043a\u0446\u0438\u044f \u201e\u0414\u0443\u043d\u0430\u0432\u0441\u043a\u0438 \u0440\u0430\u0439\u043e\u043d\u201c",
    formsUrl:
      "https://www.bd-dunav.bg/content/razreshitelen-rejim/registraciia-na-vodovzemni-saorajeniia/",
    existingRegisterUrl: null,
    existingRegisterSearchable: false,

    formExistingWellPermitUrl:
      "https://www.bd-dunav.org/uploads/content/files/Razreshitelen%20rejim/Blanki%20za%20zaiavlenia%20za%20izdavane%20na%20razreshitelni/korigirani%20blanki%20-%2016.04.2020/podzemni/15%20%D0%9E%D0%B1%D1%80%D0%B0%D0%B7%D0%B5%D1%86%20%D0%BA%D1%8A%D0%BC%20%D0%B7%D0%B0%D0%BF%D0%BE%D0%B2%D0%B5%D0%B4%20%D0%BE%D0%B1%D1%80%D0%B0%D0%B7%D1%86%D0%B8%20%D0%97%D0%92-2.docx",
    formAmendGroundwaterPermitUrl:
      "https://www.bd-dunav.org/uploads/content/files/Razreshitelen%20rejim/Blanki%20za%20zaiavlenia%20za%20izdavane%20na%20razreshitelni/korigirani%20blanki%20-%2016.04.2020/podzemni/32%20%D0%9E%D0%B1%D1%80%D0%B0%D0%B7%D0%B5%D1%86%20%D0%BA%D1%8A%D0%BC%20%D0%B7%D0%B0%D0%BF%D0%BE%D0%B2%D0%B5%D0%B4%20%D0%BE%D0%B1%D1%80%D0%B0%D0%B7%D1%86%D0%B8%20%D0%97%D0%92-2.docx",

    formOldOwnUseRg2Url:
      "https://www.bd-dunav.bg/uploads/content/files/Razreshitelen%20rejim/Uvedomlenie%20i%20zayavlenie%20za%20Kl%20sobstv%20potr/Registracia_Kladenci_fizicheski%20lica%202%20-%20fin.doc",

    formNormalOwnUseRg1Url:
      "https://www.bd-dunav.bg/uploads/content/files/Razreshitelen%20rejim/Uvedomlenie%20i%20zayavlenie%20za%20Kl%20sobstv%20potr/Registracia_Kladenci_fizicheski%20lica%201-%20fin.doc",

    existingRegisterLookupNote:
      "\u0411\u0414\u0414\u0420 \u043d\u0435 \u043f\u0443\u0431\u043b\u0438\u043a\u0443\u0432\u0430 \u043e\u0442\u0434\u0435\u043b\u0435\u043d \u043e\u043d\u043b\u0430\u0439\u043d \u0440\u0435\u0433\u0438\u0441\u0442\u044a\u0440 \u0441 \u0442\u044a\u0440\u0441\u0430\u0447\u043a\u0430 \u0437\u0430 \u0442\u0435\u0437\u0438 \u043a\u043b\u0430\u0434\u0435\u043d\u0446\u0438. \u0417\u0430 \u043f\u0440\u043e\u0432\u0435\u0440\u043a\u0430 \u0441\u0435 \u043f\u043e\u0434\u0430\u0432\u0430 \u0437\u0430\u043f\u0438\u0442\u0432\u0430\u043d\u0435 \u0434\u043e \u0411\u0430\u0441\u0435\u0439\u043d\u043e\u0432\u0430 \u0434\u0438\u0440\u0435\u043a\u0446\u0438\u044f \u201e\u0414\u0443\u043d\u0430\u0432\u0441\u043a\u0438 \u0440\u0430\u0439\u043e\u043d\u201c \u0441 \u0434\u0430\u043d\u043d\u0438 \u0437\u0430 \u0441\u043e\u0431\u0441\u0442\u0432\u0435\u043d\u0438\u043a\u0430, \u0438\u043c\u043e\u0442\u0430 \u0438 \u043c\u0435\u0441\u0442\u043e\u043f\u043e\u043b\u043e\u0436\u0435\u043d\u0438\u0435\u0442\u043e \u043d\u0430 \u0441\u043e\u043d\u0434\u0430\u0436\u0430.",

    formOwnUseUg1Url:
      "https://bsbd.bg/ObrazciZayawleniq/Uvedomlenie_Kladenci_fizicheski%20lica.doc",

    formNewWellPermitUrl:
      "https://bsbd.bg/ObrazciZayawleniq/14%20%D0%9E%D0%B1%D1%80%D0%B0%D0%B7%D0%B5%D1%86%20%D0%BA%D1%8A%D0%BC%20%D0%B7%D0%B0%D0%BF%D0%BE%D0%B2%D0%B5%D0%B4%20%D0%BE%D0%B1%D1%80%D0%B0%D0%B7%D1%86%D0%B8%20%D0%97%D0%92%20%2840%29.docx",
},
  BG2: {
    directorate: "black-sea",
    name: "\u0411\u0430\u0441\u0435\u0439\u043d\u043e\u0432\u0430 \u0434\u0438\u0440\u0435\u043a\u0446\u0438\u044f \u201e\u0427\u0435\u0440\u043d\u043e\u043c\u043e\u0440\u0441\u043a\u0438 \u0440\u0430\u0439\u043e\u043d\u201c",
    formsUrl: "https://www.bsbd.bg/bg/formulqri.html",
    existingRegisterUrl:
      "https://www.bsbd.bg/bg/register.html",
    existingRegisterSearchable: true,
    existingRegisterLookupNote: null,

    formExistingWellPermitUrl:
      "https://www.bsbd.bg/ObrazciZayawleniq/15%20%D0%9E%D0%B1%D1%80%D0%B0%D0%B7%D0%B5%D1%86%20%D0%BA%D1%8A%D0%BC%20%D0%B7%D0%B0%D0%BF%D0%BE%D0%B2%D0%B5%D0%B4%20%D0%BE%D0%B1%D1%80%D0%B0%D0%B7%D1%86%D0%B8%20%D0%97%D0%92%20%2814%29.docx",
    formAmendGroundwaterPermitUrl:
      "https://www.bsbd.bg/ObrazciZayawleniq/32%20%D0%9E%D0%B1%D1%80%D0%B0%D0%B7%D0%B5%D1%86%20%D0%BA%D1%8A%D0%BC%20%D0%B7%D0%B0%D0%BF%D0%BE%D0%B2%D0%B5%D0%B4%20%D0%BE%D0%B1%D1%80%D0%B0%D0%B7%D1%86%D0%B8%20%D0%97%D0%92%20%289%29.docx",

    formOldOwnUseRg2Url:
      "https://www.bsbd.bg/ObrazciZayawleniq/Registracia_Kladenci_fizicheski%20lica%202.doc",

    formNormalOwnUseRg1Url:
      "https://www.bsbd.bg/ObrazciZayawleniq/Registracia_Kladenci_fizicheski%20lica%201.doc",

    formOwnUseUg1Url:
      "https://bsbd.bg/ObrazciZayawleniq/Uvedomlenie_Kladenci_fizicheski%20lica.doc",

    formNewWellPermitUrl:
      "https://bsbd.bg/ObrazciZayawleniq/14%20%D0%9E%D0%B1%D1%80%D0%B0%D0%B7%D0%B5%D1%86%20%D0%BA%D1%8A%D0%BC%20%D0%B7%D0%B0%D0%BF%D0%BE%D0%B2%D0%B5%D0%B4%20%D0%BE%D0%B1%D1%80%D0%B0%D0%B7%D1%86%D0%B8%20%D0%97%D0%92%20%2840%29.docx",
},
  BG3: {
    directorate: "east-aegean",
    name: "\u0411\u0430\u0441\u0435\u0439\u043d\u043e\u0432\u0430 \u0434\u0438\u0440\u0435\u043a\u0446\u0438\u044f \u201e\u0418\u0437\u0442\u043e\u0447\u043d\u043e\u0431\u0435\u043b\u043e\u043c\u043e\u0440\u0441\u043a\u0438 \u0440\u0430\u0439\u043e\u043d\u201c",
    formsUrl: "https://earbd.bg/indexdetails.php?menu_id=285",
    existingRegisterUrl:
      "https://earbd.bg/Vodovzemni_syorzheniya-p2452",
    existingRegisterSearchable: true,
    existingRegisterLookupNote: null,

    formExistingWellPermitUrl:
      "https://www.moew.government.bg/static/media/ups/tiny/filebase/Water/Zaiavlenia_obraztsi_vodi/obrazci%202020/15%20%D0%9E%D0%B1%D1%80%D0%B0%D0%B7%D0%B5%D1%86%20%D0%BA%D1%8A%D0%BC%20%D0%B7%D0%B0%D0%BF%D0%BE%D0%B2%D0%B5%D0%B4%20%D0%BE%D0%B1%D1%80%D0%B0%D0%B7%D1%86%D0%B8%20%D0%97%D0%92.docx",
    formAmendGroundwaterPermitUrl:
      "https://www.moew.government.bg/static/media/ups/tiny/filebase/Water/Zaiavlenia_obraztsi_vodi/obrazci%202020/32%20%D0%9E%D0%B1%D1%80%D0%B0%D0%B7%D0%B5%D1%86%20%D0%BA%D1%8A%D0%BC%20%D0%B7%D0%B0%D0%BF%D0%BE%D0%B2%D0%B5%D0%B4%20%D0%BE%D0%B1%D1%80%D0%B0%D0%B7%D1%86%D0%B8%20%D0%97%D0%92.docx",

    formOldOwnUseRg2Url:
      "https://www.bd-dunav.bg/uploads/content/files/Razreshitelen%20rejim/Uvedomlenie%20i%20zayavlenie%20za%20Kl%20sobstv%20potr/Registracia_Kladenci_fizicheski%20lica%202%20-%20fin.doc",

    formNormalOwnUseRg1Url:
      "https://earbd.bg/files/File/Razreshitelni/Obrazci%20Razreshitelni/novi-zapoved%20direktor/2021/Uvedomlenie_Registracia_Kladenci_fizicheski%20lica%20%D0%A0%D0%931-%20fin.doc",

    formOwnUseUg1Url:
      "https://bsbd.bg/ObrazciZayawleniq/Uvedomlenie_Kladenci_fizicheski%20lica.doc",

    formNewWellPermitUrl:
      "https://bsbd.bg/ObrazciZayawleniq/14%20%D0%9E%D0%B1%D1%80%D0%B0%D0%B7%D0%B5%D1%86%20%D0%BA%D1%8A%D0%BC%20%D0%B7%D0%B0%D0%BF%D0%BE%D0%B2%D0%B5%D0%B4%20%D0%BE%D0%B1%D1%80%D0%B0%D0%B7%D1%86%D0%B8%20%D0%97%D0%92%20%2840%29.docx",
},
  BG4: {
    directorate: "west-aegean",
    name: "\u0411\u0430\u0441\u0435\u0439\u043d\u043e\u0432\u0430 \u0434\u0438\u0440\u0435\u043a\u0446\u0438\u044f \u201e\u0417\u0430\u043f\u0430\u0434\u043d\u043e\u0431\u0435\u043b\u043e\u043c\u043e\u0440\u0441\u043a\u0438 \u0440\u0430\u0439\u043e\u043d\u201c",
    formsUrl:
      "https://wabd.bg/content/%D0%B7%D0%B0%D1%8F%D0%B2%D0%BB%D0%B5%D0%BD%D0%B8%D1%8F-%D0%B8-%D0%B4%D0%B5%D0%BA%D0%BB%D0%B0%D1%80%D0%B0%D1%86%D0%B8%D0%B8/%D0%BE%D0%B1%D1%80%D0%B0%D0%B7%D1%86%D0%B8-%D0%BD%D0%B0-%D0%B7%D0%B0%D1%8F%D0%B2%D0%BB%D0%B5%D0%BD%D0%B8%D1%8F/",
    existingRegisterUrl:
      "https://wabd.bg/content/%D1%80%D0%B5%D0%B3%D0%B8%D1%81%D1%82%D1%80%D0%B8-%D0%B8-%D0%BF%D1%80%D0%BE%D1%86%D0%B5%D0%B4%D1%83%D1%80%D0%B8/%D1%80%D0%B5%D0%B3%D0%B8%D1%81%D1%82%D1%80%D0%B8-%D0%BF%D0%BE-%D0%B7%D0%B0%D0%BA%D0%BE%D0%BD%D0%B0-%D0%B7%D0%B0-%D0%B2%D0%BE%D0%B4%D0%B8%D1%82%D0%B5/%D1%80%D0%B5%D0%B3%D0%B8%D1%81%D1%82%D1%8A%D1%80-%D0%BD%D0%B0-%D0%BA%D0%BB%D0%B0%D0%B4%D0%B5%D0%BD%D1%86%D0%B8%D1%82%D0%B5-%D0%B7%D0%B0-%D0%B7%D0%B0%D0%B4%D0%BE%D0%B2%D0%BE%D0%BB%D1%8F%D0%B2%D0%B0/",
    existingRegisterSearchable: true,
    existingRegisterLookupNote: null,

    formExistingWellPermitUrl:
      "https://wabd.bg/content/wp-content/uploads/2020/04/15-%D0%9E%D0%B1%D1%80%D0%B0%D0%B7%D0%B5%D1%86-%D0%BA%D1%8A%D0%BC-%D0%B7%D0%B0%D0%BF%D0%BE%D0%B2%D0%B5%D0%B4-%D0%BE%D0%B1%D1%80%D0%B0%D0%B7%D1%86%D0%B8-%D0%97%D0%92.docx",
    formAmendGroundwaterPermitUrl:
      "https://wabd.bg/content/wp-content/uploads/2020/04/32-%D0%9E%D0%B1%D1%80%D0%B0%D0%B7%D0%B5%D1%86-%D0%BA%D1%8A%D0%BC-%D0%B7%D0%B0%D0%BF%D0%BE%D0%B2%D0%B5%D0%B4-%D0%BE%D0%B1%D1%80%D0%B0%D0%B7%D1%86%D0%B8-%D0%97%D0%92.docx",

    formOldOwnUseRg2Url:
      "https://wabd.bg/content/wp-content/uploads/2020/05/Registracia_Kladenci_fizicheski-lica_%D0%A0%D0%932-fin.doc",

    formNormalOwnUseRg1Url:
      "https://wabd.bg/content/wp-content/uploads/2020/05/Registracia_Kladenci_fizicheski-lica_%D0%A0%D0%931.doc",

    formOwnUseUg1Url:
      "https://bsbd.bg/ObrazciZayawleniq/Uvedomlenie_Kladenci_fizicheski%20lica.doc",

    formNewWellPermitUrl:
      "https://bsbd.bg/ObrazciZayawleniq/14%20%D0%9E%D0%B1%D1%80%D0%B0%D0%B7%D0%B5%D1%86%20%D0%BA%D1%8A%D0%BC%20%D0%B7%D0%B0%D0%BF%D0%BE%D0%B2%D0%B5%D0%B4%20%D0%BE%D0%B1%D1%80%D0%B0%D0%B7%D1%86%D0%B8%20%D0%97%D0%92%20%2840%29.docx",
},
} as const;



export const LUNA_PROCEDURE_METADATA = {
  source: "EXISTING_SONDI_LEGAL_INFRASTRUCTURE",
  source_status: "INHERITED_PROCEDURAL_GUIDANCE",
  current_legal_effect_verified: false,
  form_availability_verified: false,
  national_form_acceptance_verified: false,
  requires_normative_cross_reference: true
} as const;

export function getLunaAdministrativeForms(
  basinCode: string
) {

  if (
    !Object.prototype.hasOwnProperty.call(
      BASIN_FORM_CATALOGUE,
      basinCode
    )
  ) {
    return {
      error: "UNKNOWN_BASIN_CODE",
      available_basins: ["BG1", "BG2", "BG3", "BG4"]
    };
  }

  const basin = BASIN_FORM_CATALOGUE[
    basinCode as keyof typeof BASIN_FORM_CATALOGUE
  ];

  const forms = [
    {
      code: "UG1",
      purpose: "PRE_CONSTRUCTION_NOTIFICATION",
      url: basin.formOwnUseUg1Url
    },
    {
      code: "RG1",
      purpose: "ORDINARY_NEW_WELL_REGISTRATION",
      url: basin.formNormalOwnUseRg1Url
    },
    {
      code: "RG2",
      purpose: "TRANSITIONAL_OLD_WELL_REGISTRATION",
      url: basin.formOldOwnUseRg2Url
    },
    {
      code: "14",
      purpose: "NEW_GROUNDWATER_FACILITY_PERMIT",
      url: basin.formNewWellPermitUrl
    },
    {
      code: "15",
      purpose: "EXISTING_GROUNDWATER_FACILITY_PERMIT",
      url: basin.formExistingWellPermitUrl
    },
    {
      code: "32",
      purpose: "GROUNDWATER_PERMIT_AMENDMENT",
      url: basin.formAmendGroundwaterPermitUrl
    }
  ].map(form => ({
    ...form,
    publisher_hostname: new URL(form.url).hostname,
    availability: "CATALOGUED_NOT_LIVE_CHECKED",
    applicability: "REQUIRES_CURRENT_FORM_VERIFICATION"
  }));

  return {
    ...LUNA_PROCEDURE_METADATA,
    basin_code: basinCode,
    receiving_authority: basin.name,
    forms_catalogue_url: basin.formsUrl,
    register_url: basin.existingRegisterUrl,
    forms,
    note:
      "The publisher of a standard form is not necessarily " +
      "the competent receiving authority. Verify the form " +
      "version and acceptance before submission."
  };
}



// LUNA_ADMINISTRATIVE_TOOL_V1

function administrativeDocument(
  url: string,
  title: string
) {

  return {
    url,
    related_title: title,
    hostname: new URL(url).hostname,
    format: /\.pdf(?:$|\?)/i.test(url)
      ? "pdf" : "web",
    availability: "CATALOGUED_NOT_LIVE_CHECKED"
  };
}

export function findLunaAdministrativeForms(
  args: {
    basin_code: string;
    form_code?: string | null;
  }
) {

  const result = getLunaAdministrativeForms(
    args.basin_code.toUpperCase()
  );

  if ("error" in result) {
    return result;
  }

  const wanted = String(
    args.form_code ?? ""
  ).trim().toUpperCase();

  const forms = result.forms.filter(form =>
    !wanted || form.code === wanted
  );

  if (wanted && !forms.length) {

    return {
      error: "FORM_CODE_NOT_FOUND",
      available_codes:
        result.forms.map(form => form.code)
    };
  }

  return {
    ...result,
    forms,
    documents: forms.map(form =>
      administrativeDocument(
        form.url,
        "Administrative form " + form.code
      )
    )
  };
}

export function getLunaMineralAdministrativeProcedure(
  args: {
    facility_id?: string | null;
    deposit_id?: string | null;
    stage: string;
  }
) {

  const facilityId = String(
    args.facility_id ?? ""
  ).trim();

  const depositId = String(
    args.deposit_id ?? ""
  ).trim();

  const stage = String(
    args.stage ?? ""
  ).toUpperCase();

  if (
    stage !== "EXISTING_FACILITY" &&
    stage !== "NEW_FACILITY"
  ) {
    return {
      error: "INVALID_PROCEDURE_STAGE"
    };
  }

  if (!facilityId && !depositId) {
    return {
      error: "LEGAL_IDENTITY_REQUIRED",
      note:
        "Find the exact mineral deposit or facility first."
    };
  }

  const facility = facilityId
    ? resolveMineralFacilityLegalContext(facilityId)
    : null;

  if (facilityId && !facility) {
    return {
      error: "LEGAL_FACILITY_NOT_FOUND"
    };
  }

  if (
    facility &&
    depositId &&
    facility.legal.depositId !== depositId
  ) {
    return {
      error: "FACILITY_DEPOSIT_MISMATCH"
    };
  }

  const resolvedDepositId =
    facility?.legal.depositId ||
    depositId;

  const deposit = resolvedDepositId
    ? getMineralLegalDepositById(resolvedDepositId)
    : null;

  if (!deposit) {
    return {
      error: "LEGAL_DEPOSIT_NOT_FOUND"
    };
  }

  const useExactFacility =
    stage === "EXISTING_FACILITY" &&
    facility !== null;

  if (
    stage === "EXISTING_FACILITY" &&
    !useExactFacility
  ) {
    return {
      error: "EXACT_FACILITY_REQUIRED",
      deposit_id: deposit.deposit_id,
      facility_ids: deposit.facility_ids ?? [],
      note:
        "An existing-facility procedure requires " +
        "the exact facility identity."
    };
  }

  const context = {
    managementStatus: useExactFacility
      ? facility.legal.effectiveManagementStatus
      : deposit.management_status ?? null,

    municipality: useExactFacility
      ? facility.identity.municipality
      : null,

    delegatedMunicipality: useExactFacility
      ? facility.legal.effectiveDelegatedMunicipality
      : deposit.delegated_municipality ?? null,

    managingAuthority: useExactFacility
      ? facility.legal.effectiveManagingAuthority
      : deposit.managing_authority ?? null,

    ownershipStatus:
      deposit.ownership_status ?? null
  };

  const model =
    stage === "NEW_FACILITY"
      ? getNewMineralFacilityProcedureModel(context)
      : getMineralFacilityProcedureModel(context);

  return {
    ...LUNA_PROCEDURE_METADATA,

    stage,

    deposit_id: deposit.deposit_id,

    deposit_name: deposit.canonical_name,

    facility_id: useExactFacility
      ? facility.facilityId
      : null,

    management_verified_on:
      deposit.management_verified_on ?? null,

    management_current_caveat:
      deposit.management_current_caveat ?? null,

    legal_context: context,

    procedure: model,

    documents: model.officialLinks.map(link =>
      administrativeDocument(
        link.url,
        link.label
      )
    ),

    proposed_facility_membership:
      stage === "NEW_FACILITY"
        ? "NOT_ESTABLISHED"
        : "NOT_APPLICABLE",

    note:
      "Inherited procedural guidance is not an " +
      "official administrative decision. Verify the " +
      "legal provisions, actual management status, " +
      "applicant eligibility, purpose and current forms. " +
      "A nearby existing facility does not establish " +
      "the legal membership of a proposed borehole."
  };
}


(function () {
    "use strict";

    // SONDI_DOCUMENTED_BOREHOLE_PROFILE_V1

    const esc = value => String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

    function number(value) {

        if (
            value === null ||
            value === undefined ||
            value === "" ||
            typeof value === "boolean"
        ) return null;

        if (
            typeof value !== "number" &&
            typeof value !== "string"
        ) return null;

        const n = Number(
            String(value).trim().replace(",", ".")
        );

        return Number.isFinite(n) ? n : null;
    }

    function firstNumber(obj, keys) {

        for (const key of keys) {
            const n = number(obj?.[key]);
            if (n !== null) return n;
        }

        return null;
    }

    function firstText(obj, keys) {

        for (const key of keys) {

            const value = obj?.[key];

            if (
                typeof value === "string" &&
                value.trim()
            ) return value.trim();
        }

        return "";
    }

    function intervalBounds(obj) {

        const from = firstNumber(obj, [
            "from_m",
            "depth_from_m",
            "top_m",
            "start_depth_m"
        ]);

        const to = firstNumber(obj, [
            "to_m",
            "depth_to_m",
            "bottom_m",
            "end_depth_m"
        ]);

        if (
            from === null ||
            to === null ||
            from < 0 ||
            to <= from
        ) return null;

        return { from, to };
    }

    function intervalList(value) {

        if (Array.isArray(value)) return value;

        if (
            value &&
            typeof value === "object"
        ) {

            for (const key of [
                "intervals",
                "lithological_intervals",
                "layers",
                "records"
            ]) {

                if (Array.isArray(value[key])) {
                    return value[key];
                }
            }

            return [value];
        }

        return [];
    }


    /* SONDI_ADAPTIVE_PROFILE_V2 */

    const materialClasses = [
        ["soil","#82694f",/почв|хумус|soil/i],
        ["loess","#d8bb82",/льос|loess/i],
        ["clay","#b77d52",/глин[аи]\b|глин[аи](?![а-я])|\bclays?\b/iu],
        ["sand","#e8ca80",/пясък|пясъци|\bsands?\b/i],
        ["sandstone","#caa66d",/пясъчник|пясъчници|sandstones?/i],
        ["gravel","#b5a28a",/чакъл|чакъли|валун|gravels?|boulders?/i],
        ["conglomerate","#9c8b72",/конгломерат|conglomerate/i],
        ["limestone","#a5c9da",/варовик|варовици|limestones?/i],
        ["dolomite","#839fb8",/доломит|dolomite/i],
        ["marl","#a7b78a",/мергел|marls?/i],
        ["siltstone","#b5b69d",/алевролит|алеврит|siltstone/i],
        ["argillite","#81766a",/аргилит|argillite/i],
        ["granite","#d29a9a",/гранит|granite/i],
        ["granodiorite","#ba9995",/гранодиорит|granodiorite/i],
        ["gneiss","#b3a5cd",/гнайс|gneiss/i],
        ["schist","#8e9da7",/шист|schist/i],
        ["amphibolite","#739b91",/амфиболит|amphibolite/i],
        ["marble","#e0e5eb",/мрамор|marble/i],
        ["quartz","#cbdedb",/кварцит|quartzite/i],
        ["volcanic","#9b8e9c",/андезит|базалт|риолит|трахит|латит|andesite|basalt|rhyolite/i],
        ["tuff","#a9b69a",/туф|tuff/i],
        ["coal","#52525b",/въглищ|лигнит|coal|lignite/i],
        ["tectonic","#c299ba",/милонит|разломна зона|тектонска зона|mylonite|fault zone/i],
        ["fill","#a18d7d",/антропоген|насип|artificial fill/i],
        ["diatomite","#ddd6ab",/диатомит|diatomite/i]
    ];

    function materialStyle(value) {

        const s=String(value || "").toLowerCase();

        if (
            !s ||
            /неустановен материал|материалът не е описан|материалите не са описани|unknown material|not described/i.test(s)
        ) {
            return {
                color:"#e2e8f0",
                pattern:"unknown",
                label:"Неустановен материал"
            };
        }

        // Do not infer the predominant rock from
        // adjectives such as clayey or calcareous.

        let normalized=s
            .replace(/гранитогнайс[а-я]*/giu,"гнайс")
            .replace(/гранитизира[а-я]*/giu,"")
            .replace(/гранодиорит[а-я]*/giu,"гранодиорит")
            .replace(/амфиболитови\s+гнайси/giu,"гнайси");

        const matches=materialClasses.filter(
            ([id,color,pattern])=>pattern.test(normalized)
        );

        if (!matches.length) {

            return {
                color:"#cbd5e1",
                pattern:"",
                label:"Друг документиран материал"
            };
        }

        if (matches.length>1) {

            return {
                color:matches[0][1],
                secondary:matches[1][1],
                pattern:"mixed",
                label:"Смесено литоложко описание"
            };
        }

        return {
            color:matches[0][1],
            pattern:"",
            label:""
        };
    }

    function materialColor(value) {
        return materialStyle(value).color;
    }


    const sondiExactLithologyTranslations = Object.freeze({
    "Calcareous marls": "Варовити мергели",
    "Chalk-like limestones": "Кредоподобни варовици",
    "Clayey limestones": "Глинести варовици",
    "Dense grey and dark-grey clays": "Плътни сиви и тъмносиви глини",
    "Eocene: nummulitic limestones from 635 to 651 m, followed by alternating fine quartz sands and sandstones": "Еоцен: нумулитни варовици от 635 до 651 м, последвани от редуване на фини кварцови пясъци и пясъчници",
    "Hauterivian: marls with limestones at base": "Хотрив: мергели с варовици в основата",
    "Hauterivian: marls, basal limestones": "Хотрив: мергели, варовици в основата",
    "Hauterivian: marls, limestones at base": "Хотрив: мергели, варовици в основата",
    "Kardam layered succession, main carbonate-conglomerate-bearing package, Eifelian": "Кардамска слоеста последователност, основен карбонатно-конгломератен пакет, айфел",
    "Kardam layered succession, third sulphate-bearing package; Givetian conodont fauna": "Кардамска слоеста последователност, трети сулфатосъдържащ пакет; живетска конодонтова фауна",
    "Limestones and sandstones": "Варовици и пясъчници",
    "Limestones, dolomites, marls, clays and sandstones": "Варовици, доломити, мергели, глини и пясъчници",
    "Limestones, dolomitized limestones and dolomites, unevenly karstified": "Варовици, доломитизирани варовици и доломити, неравномерно окарстени",
    "Lower Cretaceous Hauterivian: sandstones, below 800 m clayey unevenly sandy marls": "Долна креда, хотрив: пясъчници, под 800 м глинести неравномерно песъчливи мергели",
    "Lower Cretaceous Hauterivian: strong grey sandstones grading into clayey marls": "Долна креда, хотрив: здрави сиви пясъчници, преминаващи в глинести мергели",
    "Lower Cretaceous Valanginian: dense limestones and dolomites, locally fractured and karstified": "Долна креда, валанжин: плътни варовици и доломити, локално напукани и окарстени",
    "Lower Cretaceous Valanginian: karstified and fractured limestones": "Долна креда, валанжин: окарстени и напукани варовици",
    "Lower-Middle Eocene: limestones": "Долен–среден еоцен: варовици",
    "Lower-Middle Eocene: nummulitic limestones, fine quartz sands and sandstones": "Долен–среден еоцен: нумулитни варовици, фини кварцови пясъци и пясъчници",
    "Lower-Middle Eocene: nummulitic limestones, sands and sandstones": "Долен–среден еоцен: нумулитни варовици, пясъци и пясъчници",
    "Lower-Middle Eocene: sandstones and limestones": "Долен–среден еоцен: пясъчници и варовици",
    "Malm-Valanginian: Kaspičan Formation limestones, partially crystalline or dolomitized; probable limestone-dolomite unit at base": "Малм–валанжин: варовици от Каспичанската свита, частично кристалинни или доломитизирани; вероятен варовиково-доломитен комплекс в основата",
    "Malm-Valanginian: hard crystalline limestones, dolomites and dolomitized limestones, fractured and karstified": "Малм–валанжин: здрави кристалинни варовици, доломити и доломитизирани варовици, напукани и окарстени",
    "Malm-Valanginian: limestones alternating with dolomitic limestones and dolomites": "Малм–валанжин: варовици в редуване с доломитни варовици и доломити",
    "Malm-Valanginian: limestones, dolomitized limestones and dolomites": "Малм–валанжин: варовици, доломитизирани варовици и доломити",
    "Malm-Valanginian: strong light-grey limestones alternating irregularly with dolomitized limestones and dolomites": "Малм–валанжин: здрави светлосиви варовици, неравномерно редуващи се с доломитизирани варовици и доломити",
    "Middle Eocene: dense sandy organogenic limestones": "Среден еоцен: плътни песъчливи органогенни варовици",
    "Middle Eocene: dense strong microcrystalline sandy and organogenic limestones": "Среден еоцен: плътни здрави микрокристалинни песъчливи и органогенни варовици",
    "Middle Eocene: glauconitic limestones and marls, then fine polymict glauconitic sands from 602 m": "Среден еоцен: глауконитови варовици и мергели, следвани от фини полимиктови глауконитови пясъци от 602 м",
    "Middle Eocene: limestones and sandstones": "Среден еоцен: варовици и пясъчници",
    "Middle Eocene: limestones, sandstones and sands": "Среден еоцен: варовици, пясъчници и пясъци",
    "Neogene Karvuna Formation: dense or porous shelly limestones, locally karstified": "Неоген, Карвунска свита: плътни или порести черупчести варовици, локално окарстени",
    "Neogene: alternating limestones, diatomites, marls, sandstones and clays": "Неоген: редуване на варовици, диатомити, мергели, пясъчници и глини",
    "Neogene: alternating limestones, marls and clays": "Неоген: редуване на варовици, мергели и глини",
    "Neogene: calcareous and sandy clays": "Неоген: варовити и песъчливи глини",
    "Neogene: diatomites": "Неоген: диатомити",
    "Neogene: diatomites, clayey limestones, marls and calcareous clays": "Неоген: диатомити, глинести варовици, мергели и варовити глини",
    "Neogene: diatomites, clayey limestones, marls, calcareous clays": "Неоген: диатомити, глинести варовици, мергели, варовити глини",
    "Neogene: grey dense limestones, alternating marls, plastic clays, sandy interbeds and diatomites": "Неоген: сиви плътни варовици, редуващи се мергели, пластични глини, песъчливи прослойки и диатомити",
    "Neogene: limestones, sands, clays and marls": "Неоген: варовици, пясъци, глини и мергели",
    "Neogene: limestones, sandstones and dolomitized marls": "Неоген: варовици, пясъчници и доломитизирани мергели",
    "Neogene: limestones, sandstones, clays and marls": "Неоген: варовици, пясъчници, глини и мергели",
    "Neogene: limestones, sandstones, dolomites, marls and clays": "Неоген: варовици, пясъчници, доломити, мергели и глини",
    "Neogene: marls, limestones, dolomites, clays and sandstones": "Неоген: мергели, варовици, доломити, глини и пясъчници",
    "Neogene: organogenic limestones and grey to grey-whitish calcareous sandy clays": "Неоген: органогенни варовици и сиви до сивобелезникави варовити песъчливи глини",
    "Oligocene: clays": "Олигоцен: глини",
    "Oligocene: clays with manganese mineralization": "Олигоцен: глини с манганова минерализация",
    "Oligocene: clays, clayey sandstones and marls": "Олигоцен: глини, глинести пясъчници и мергели",
    "Oligocene: dark grey clays, basal fine-grained clayey sandstones": "Олигоцен: тъмносиви глини, дребнозърнести глинести пясъчници в основата",
    "Oligocene: grey clays grading into fine-grained clayey sandstones": "Олигоцен: сиви глини, преминаващи в дребнозърнести глинести пясъчници",
    "Oligocene: grey to dark-grey clays, basal clayey sandstones": "Олигоцен: сиви до тъмносиви глини, глинести пясъчници в основата",
    "Oligocene: grey-green non-calcareous plastic clays, sandy clayey marl interbeds and basal sandstones": "Олигоцен: сивозелени неваровити пластични глини, прослойки от песъчливи глинести мергели и пясъчници в основата",
    "Oligocene: manganese-carbonate and manganese-silicate clays": "Олигоцен: манганово-карбонатни и манганово-силикатни глини",
    "Oligocene: marls": "Олигоцен: мергели",
    "Oligocene: plastic non-calcareous clays": "Олигоцен: пластични неваровити глини",
    "Oligocene: plastic non-calcareous clays; sandy layer at 320 m and manganese-bearing clay in lower part": "Олигоцен: пластични неваровити глини; песъчлив пласт на 320 м и манганосъдържаща глина в долната част",
    "Paleogene Aladan and Dikilitash formations: nummulitic limestones, quartz sands and sandstone interbeds": "Палеоген, Аладънска и Дикилиташка свита: нумулитни варовици, кварцови пясъци и пясъчникови прослойки",
    "Paleogene Avren Formation: grey-green clayey marls": "Палеоген, Авренска свита: сивозелени глинести мергели",
    "Paleogene Ruslar Formation: grey to grey-green clays, sandy at base, with manganese ore": "Палеоген, Русларска свита: сиви до сивозелени глини, песъчливи в основата, с манганова руда",
    "Permian: coarse and very coarse-grained sandstones": "Перм: едрозърнести и много едрозърнести пясъчници",
    "Presumed Lower Eocene: dense clays and marls interbedded with clayey limestones": "Предполагаем долен еоцен: плътни глини и мергели с прослойки от глинести варовици",
    "Quaternary deluvium: sandy silty clays, weathered marl and limestone fragments": "Кватернерен делувий: песъчливо-алевритови глини, късове от изветрели мергели и варовици",
    "Quaternary deluvium: sandy-clayey deposits, silty-sandy clays, weathered marl and limestone fragments": "Кватернерен делувий: песъчливо-глинести отложения, алевритно-песъчливи глини, късове от изветрели мергели и варовици",
    "Quaternary: loess and clayey loess": "Кватернер: льос и глинест льос",
    "Quaternary: loess-like clays": "Кватернер: льосовидни глини",
    "Quaternary: modern marine sands": "Кватернер: съвременни морски пясъци",
    "Quaternary: sands and sandstones": "Кватернер: пясъци и пясъчници",
    "Quaternary: sandstones": "Кватернер: пясъчници",
    "Quaternary: sandy clays": "Кватернер: песъчливи глини",
    "Quaternary: soil and sandy clay": "Кватернер: почва и песъчлива глина",
    "Quaternary: soil and silty clay": "Кватернер: почва и алевритова глина",
    "Quaternary: soil layer and sandy clay": "Кватернер: почвен слой и песъчлива глина",
    "Quaternary: soil, loam and gravel": "Кватернер: почва, суглинка и чакъл",
    "Quaternary: soil, sandy clays and gravels": "Кватернер: почва, песъчливи глини и чакъли",
    "Red-brown sandstones, siltstones and argillites": "Червенокафяви пясъчници, алевролити и аргилити",
    "Soil and clays": "Почва и глини",
    "Upper Cretaceous: compact limestones with flint nodules, softer whitish limestones toward base": "Горна креда: плътни варовици с кремъчни ядки, по-меки белезникави варовици към основата",
    "Upper Cretaceous: grey-white microgranular limestones and marls with flint nodules below 670 m": "Горна креда: сивобели микрозърнести варовици и мергели с кремъчни ядки под 670 м",
    "Upper Cretaceous: limestones": "Горна креда: варовици",
    "Upper Cretaceous: limestones with flint nodules": "Горна креда: варовици с кремъчни ядки",
    "Upper Cretaceous: white saccharoidal chalk-like limestones": "Горна креда: бели захаровидни кредоподобни варовици",
    "Upper Eocene: dense sandy marls": "Горен еоцен: плътни песъчливи мергели",
    "Upper Eocene: grey-green clayey sandy marls and glauconitic sandstone interbeds": "Горен еоцен: сивозелени глинести песъчливи мергели и прослойки от глауконитови пясъчници",
    "Upper Eocene: grey-green irregularly sandy marls": "Горен еоцен: сивозелени неравномерно песъчливи мергели",
    "Upper Eocene: grey-green unevenly sandy marls": "Горен еоцен: сивозелени неравномерно песъчливи мергели",
    "Upper Eocene: light grey-greenish sandy marls, dense and calcareous at base": "Горен еоцен: светлосивозеленикави песъчливи мергели, плътни и варовити в основата",
    "Upper Eocene: limestones, nummulitic sands and sandstones": "Горен еоцен: варовици, нумулитни пясъци и пясъчници",
    "Upper Eocene: marls": "Горен еоцен: мергели",
    "Upper Eocene: marls and limestones": "Горен еоцен: мергели и варовици",
    "Valanginian: hard grey crystalline limestones, dolomites and dolomitized limestones, unevenly fractured and karstified": "Валанжин: здрави сиви кристалинни варовици, доломити и доломитизирани варовици, неравномерно напукани и окарстени",
    "Valanginian: hard limestones locally grading into grey dolomitized limestones, variably karstified": "Валанжин: здрави варовици, локално преминаващи в сиви доломитизирани варовици, с различна степен на окарстяване"
});

    function publicMaterial(value) {

        const text=String(value || "").trim();

        if (!text) return "Материалът не е описан";

        const translations={
            "Upper Cretaceous: limestones":
                "Горна креда: варовици",
            "Upper Eocene: marls and limestones":
                "Горен еоцен: мергели и варовици",
            "Upper Eocene: marls":
                "Горен еоцен: мергели",
            "Quaternary: loess-like clays":
                "Кватернер: льосовидни глини",
            "Quaternary: soil and sandy clay":
                "Кватернер: почва и песъчлива глина",
            "Soil and clays":
                "Почва и глини",
            "Calcareous marls":
                "Варовити мергели",
            "Limestones and sandstones":
                "Варовици и пясъчници",
            "Clayey limestones":
                "Глинести варовици",
            "Oligocene: clays":
                "Олигоцен: глини",
            "Oligocene: marls":
                "Олигоцен: мергели",
            "Quaternary: sandy clays":
                "Кватернер: песъчливи глини",
            "Quaternary: sandstones":
                "Кватернер: пясъчници",
            "Neogene: diatomites":
                "Неоген: диатомити",
            "Quaternary: modern marine sands":
                "Кватернер: съвременни морски пясъци"
        };

        return sondiExactLithologyTranslations[text]
            || translations[text]
            || text;
    }

    function collect(data) {

        const model = {
            depth: null,
            lithology: [],
            drilling: [],
            casing: [],
            cementation: [],
            filters: [],
            openHole: [],
            intake: [],
            excludedIntervals: 0
        };

        const fingerprints = new Set();

        function add(kind, item) {

            if (
                !item ||
                typeof item !== "object"
            ) return;


            if (
                item.interpretation_only === true ||
                item.needs_spatial_review === true
            ) {
                model.excludedIntervals++;
                return;
            }

            const bounds = intervalBounds(item);

            if (!bounds) {
                model.excludedIntervals++;
                return;
            }

            const material = firstText(item, [
                "expected_material_bg",
                "material_bg",
                "material_original",
                "material_normalized",
                "material",
                "description_bg",
                "description"
            ]);

            const row = {
                ...bounds,
                material,
                approximate:
                    item.graphical_approximation === true ||
                    item.from_range_m != null ||
                    item.to_range_m != null,
                depthReference:
                    typeof item.depth_reference === "string"
                        ? item.depth_reference
                        : "",
                diameter: firstNumber(item, [
                    "casing_diameter_mm",
                    "diameter_mm",
                    "open_hole_diameter_mm"
                ]),
                innerDiameter: firstNumber(item, [
                    "internal_diameter_mm"
                ]),
                cemented:
                    typeof item.annular_cementation === "boolean"
                        ? item.annular_cementation
                        : typeof item.cemented === "boolean"
                            ? item.cemented
                            : null,
                source: firstText(item, [
                    "source_reference",
                    "source_id"
                ])
            };

            const fingerprint =
                kind + ":" + JSON.stringify(row);

            if (fingerprints.has(fingerprint)) return;

            fingerprints.add(fingerprint);
            model[kind].push(row);
        }

        function addList(kind, value) {

            for (const item of intervalList(value)) {
                add(kind, item);
            }
        }

        function pair(kind, obj, fromKey, toKey, diameterKey) {

            const from = number(obj[fromKey]);
            const to = number(obj[toKey]);

            if (from === null || to === null) return;

            add(kind, {
                from_m: from,
                to_m: to,
                diameter_mm:
                    diameterKey ? obj[diameterKey] : null,
                source_reference: obj.source_reference
            });
        }

        function visit(obj, level = 0) {

            if (
                !obj ||
                typeof obj !== "object" ||
                level > 15
            ) return;

            if (Array.isArray(obj)) {

                for (const value of obj) {
                    visit(value, level + 1);
                }

                return;
            }

            if (
                obj.interpretation_only === true ||
                obj.needs_spatial_review === true
            ) return;

            const depth = firstNumber(obj, [
                "total_depth_m",
                "documented_total_depth_m",
                "depth_m"
            ]);

            if (
                level === 0 &&
                depth !== null &&
                depth > 0
            ) model.depth = depth;

            const mapping = {
                lithology: "lithology",
                lithological_intervals: "lithology",
                documented_lithology: "lithology",
                borehole_geology_intervals: "lithology",
                drilling_diameter_intervals: "drilling",
                casing_intervals: "casing",
                cementation_intervals: "cementation",
                filter_intervals: "filters",
                filter_intervals_m: "filters",
                open_hole_intervals: "openHole",
                documented_open_hole: "openHole",
                intake_intervals: "intake",
                documented_inflow_zones: "intake"
            };

            for (const [key, kind] of Object.entries(mapping)) {

                if (obj[key] !== undefined) {
                    addList(kind, obj[key]);
                }
            }

            pair(
                "casing", obj,
                "casing_from_m", "casing_to_m",
                "casing_diameter_mm"
            );

            pair(
                "filters", obj,
                "filter_from_m", "filter_to_m"
            );

            pair(
                "filters", obj,
                "filter_column_from_m",
                "filter_column_to_m"
            );

            pair(
                "openHole", obj,
                "open_hole_from_m", "open_hole_to_m",
                "open_hole_diameter_mm"
            );

            pair(
                "cementation", obj,
                "cemented_from_m", "cemented_to_m"
            );

            const containers = [
                "borehole_construction",
                "documented_borehole_construction",
                "documented_hydrotechnical_parameters",
                "mineral_hydrothermal_research"
            ];

            for (const key of containers) {

                if (obj[key]) {
                    visit(obj[key], level + 1);
                }
            }
        }

        visit(data);

        let maximum = 0;

        for (const kind of [
            "lithology", "drilling", "casing",
            "cementation", "filters",
            "openHole", "intake"
        ]) {

            model[kind].sort(
                (a, b) => a.from - b.from || a.to - b.to
            );

            for (const row of model[kind]) {
                maximum = Math.max(maximum, row.to);
            }
        }

        model.documentedMaximum = maximum;

        model.scaleDepth = Math.max(
            model.depth || 0,
            maximum
        );

        model.hasProfile = maximum > 0;

        model.depthConflict =
            model.depth !== null &&
            maximum > model.depth;

        return model;
    }

    function format(value) {

        return Number(value).toLocaleString(
            "bg-BG",
            { maximumFractionDigits: 3 }
        );
    }


    let profileSerial=0;

    function render(data,title,preparedModel=null) {

        const model=preparedModel || collect(data);

        if (!model.hasProfile) return "";

        const kinds=[
            ["lithology","Литология",112],
            ["drilling","Ствол",58],
            ["casing","Тръби",58],
            ["cementation","Цимент",49],
            ["filters","Филтър",49],
            ["openHole","Открит",49],
            ["intake","Вода",49]
        ];

        const active=kinds.filter(([kind])=>
            model[kind].length ||
            (
                kind==="cementation" &&
                model.casing.some(
                    row=>row.cemented!==null
                )
            )
        );

        const tracks=[];

        let x=74;

        for (const [kind,label,baseWidth] of active) {

            const w=active.length===1
                ? 215
                : baseWidth;

            tracks.push({
                kind,label,x,w
            });

            x+=w+9;
        }

        const width=Math.max(320,x+14);
        const height=650;
        const top=50;
        const bottom=40;
        const plotHeight=height-top-bottom;

        const y=depth=>
            top+depth/model.scaleDepth*plotHeight;

        const colors={
            drilling:"#94a3b8",
            casing:"#475569",
            cementation:"#a8a29e",
            filters:"#d97706",
            openHole:"#64748b",
            intake:"#0284c7"
        };

        const patternPrefix=
            "sondiProfile"+(++profileSerial);

        let defs="";

        function pattern(id,color,secondary) {

            const fullId=patternPrefix+"-"+id;

            defs+=
                '<pattern id="'+fullId+'" '+
                'width="7" height="7" '+
                'patternUnits="userSpaceOnUse">'+
                '<rect width="7" height="7" fill="'+
                color+'"/>'+
                '<path d="M-2 2L2 -2 M0 7L7 0 M5 9L9 5" '+
                'stroke="'+secondary+'" stroke-width="2"/>'+
                '</pattern>';

            return "url(#"+fullId+")";
        }

        const unknownFill=pattern(
            "unknown","#f1f5f9","#cbd5e1"
        );

        let svg=
            '<rect width="'+width+'" height="'+
            height+'" fill="#f8fafc" rx="8"/>';

        const targetStep=model.scaleDepth/8;

        const magnitude=Math.pow(
            10,Math.floor(Math.log10(targetStep))
        );

        const step=[1,2,5,10]
            .map(n=>n*magnitude)
            .find(n=>n>=targetStep)||targetStep;

        for (
            let i=0;
            i<=20 && i*step<=model.scaleDepth;
            i++
        ) {

            const depth=i*step;
            const yy=y(depth);

            svg+=
                '<line x1="58" y1="'+yy+
                '" x2="'+(width-12)+
                '" y2="'+yy+'" stroke="#e2e8f0"/>'+
                '<text x="52" y="'+(yy+4)+
                '" text-anchor="end" font-size="12" '+
                'fill="#334155">'+
                esc(format(depth))+'</text>';
        }

        svg+=
            '<text x="52" y="23" text-anchor="end" '+
            'font-size="12" fill="#334155">м</text>';

        const lithologyLegend=[];
        const constructionLegend=[];

        let approximateFound=false;
        let overlappingFound=false;

        function rowLabel(row,kind) {

            let text=format(row.from)+"–"+
                format(row.to)+" м";

            if (kind==="lithology") {
                text+=" — "+publicMaterial(row.material);
            }

            if (row.diameter!==null) {
                text+="; Ø "+format(row.diameter)+" мм";
            }

            if (row.innerDiameter!==null) {
                text+="; вътр. Ø "+
                    format(row.innerDiameter)+" мм";
            }

            if (kind==="cementation") {

                text+=row.cemented===false
                    ? " — без циментация"
                    : " — циментиран участък";
            }

            if (row.approximate) {
                text+=" — приблизителни граници";
            }

            return text;
        }

        function uniqueRows(rows) {

            const seen=new Set();

            return rows.filter(row=>{

                const signature=JSON.stringify([
                    row.from,row.to,row.material,
                    row.diameter,row.innerDiameter,
                    row.cemented,row.approximate,
                    row.depthReference
                ]);

                if (seen.has(signature)) return false;

                seen.add(signature);

                return true;
            });
        }

        for (const track of tracks) {

            const {kind,label,x,w}=track;

            svg+=
                '<text x="'+(x+w/2)+'" y="30" '+
                'font-size="11" text-anchor="middle" '+
                'fill="#334155">'+esc(label)+'</text>'+
                '<rect x="'+x+'" y="'+top+
                '" width="'+w+'" height="'+plotHeight+
                '" fill="'+unknownFill+
                '" stroke="#94a3b8"/>';

            let rows=model[kind].slice();

            if (kind==="cementation") {

                rows=rows.concat(
                    model.casing.filter(
                        row=>row.cemented!==null
                    )
                );
            }

            rows=uniqueRows(rows).sort(
                (a,b)=>a.from-b.from||a.to-b.to
            );

            // Display overlapping source intervals
            // side by side rather than covering them.

            const laneEnds=[];

            const positioned=rows.map(row=>{

                let lane=laneEnds.findIndex(
                    end=>end<=row.from
                );

                if (lane<0) {

                    lane=laneEnds.length;
                    laneEnds.push(row.to);

                }else{

                    laneEnds[lane]=row.to;
                }

                return {row,lane};
            });

            if (laneEnds.length>1) {
                overlappingFound=true;
            }

            const laneWidth=
                (w-4)/Math.max(1,laneEnds.length);

            for (
                const [index,item]
                of positioned.entries()
            ) {

                const {row,lane}=item;

                const xx=x+2+lane*laneWidth;
                const yy=y(row.from);
                const hh=y(row.to)-yy;

                let color=colors[kind]||"#94a3b8";
                let fill=color;

                const description=rowLabel(row,kind);

                if (kind==="lithology") {

                    const style=materialStyle(
                        row.material
                    );

                    color=style.color;
                    fill=color;

                    if (style.pattern==="mixed") {

                        fill=pattern(
                            "rock-"+index,
                            color,
                            style.secondary
                        );

                    }else if(
                        style.pattern==="unknown"
                    ){

                        fill=unknownFill;
                    }

                    lithologyLegend.push({
                        index:index+1,
                        row,
                        color,
                        mixed:style.pattern==="mixed",
                        description
                    });
                }

                if (
                    kind==="cementation" &&
                    row.cemented===false
                ) {

                    color="#ffffff";
                    fill="#ffffff";
                }

                if (row.approximate) {
                    approximateFound=true;
                }

                svg+=
                    '<rect x="'+xx+'" y="'+yy+
                    '" width="'+Math.max(0,laneWidth-1)+
                    '" height="'+hh+'" fill="'+fill+
                    '" stroke="#64748b" stroke-width=".7"'+
                    (row.approximate
                        ? ' stroke-dasharray="3 2"'
                        : '')+
                    '><title>'+esc(description)+
                    '</title></rect>';

                if (
                    kind==="lithology" &&
                    hh>=17 &&
                    laneWidth>=18
                ) {

                    svg+=
                        '<text x="'+(xx+laneWidth/2)+
                        '" y="'+(yy+hh/2+4)+
                        '" font-size="12" '+
                        'text-anchor="middle" '+
                        'font-weight="700" fill="#172033">'+
                        (index+1)+'</text>';
                }

                if (
                    kind==="drilling" ||
                    kind==="casing"
                ) {

                    if (
                        hh>=18 &&
                        laneWidth>=25 &&
                        row.diameter!==null
                    ) {

                        svg+=
                            '<text x="'+(xx+laneWidth/2)+
                            '" y="'+(yy+hh/2+4)+
                            '" font-size="11" '+
                            'text-anchor="middle" '+
                            'fill="'+(
                                kind==="casing"
                                    ? "#ffffff"
                                    : "#172033"
                            )+'">'+
                            esc(format(row.diameter))+
                            '</text>';
                    }
                }

                if (kind!=="lithology") {

                    constructionLegend.push({
                        label,
                        description
                    });
                }
            }
        }

        svg+=
            '<text x="52" y="'+
            (y(model.scaleDepth)+20)+
            '" text-anchor="end" font-size="12" '+
            'font-weight="600" fill="#334155">'+
            esc(format(model.scaleDepth))+'</text>';

        let result=
            '<section class="sondi-passport-section">'+
            '<h3>'+esc(title||"Графичен профил")+'</h3>'+
            '<p style="font-size:12px;color:#64748b">'+
            'Дълбочини в метри, диаметри в милиметри. '+
            'Ширината на колоните е условна.</p>'+
            '<div style="width:100%;overflow-x:auto">'+
            '<svg xmlns="http://www.w3.org/2000/svg" '+
            'viewBox="0 0 '+width+' '+height+'" '+
            'role="img" aria-label="Сондажен профил" '+
            'style="width:100%;height:auto;max-width:760px;'+
            'min-width:'+Math.min(width,400)+'px">'+
            '<defs>'+defs+'</defs>'+svg+
            '</svg></div>';

        if (lithologyLegend.length) {

            result+=
                '<div class="sondi-lithology-legend" '+
                'style="margin:12px 0">'+
                '<h4 style="margin:6px 0">'+
                'Легенда на литоложкия разрез</h4>';

            for (const item of lithologyLegend) {

                const {row,index,color,mixed}=item;

                result+=
                    '<div style="display:grid;'+
                    'grid-template-columns:24px 1fr;'+
                    'gap:9px;padding:7px 0;'+
                    'border-bottom:1px solid #e2e8f0">'+
                    '<span style="display:flex;'+
                    'align-items:center;justify-content:center;'+
                    'width:24px;height:24px;'+
                    'border:1px solid #64748b;'+
                    'border-radius:3px;background:'+color+
                    ';color:#172033;font-size:11px;'+
                    'font-weight:700">'+index+'</span>'+
                    '<div><strong>'+
                    esc(format(row.from)+"–"+
                        format(row.to)+" м")+
                    '</strong><div>'+
                    esc(publicMaterial(row.material))+
                    '</div>';

                if (row.approximate) {

                    result+=
                        '<small style="color:#92400e">'+
                        'Приблизителни граници'+
                        '</small>';
                }

                result+='</div></div>';
            }

            result+='</div>';
        }

        if (constructionLegend.length) {

            result+=
                '<details style="margin:8px 0">'+
                '<summary style="cursor:pointer">'+
                'Обозначения на конструктивните колони'+
                '</summary><ul>';

            for (const item of constructionLegend) {

                result+=
                    '<li><b>'+esc(item.label)+
                    ':</b> '+esc(item.description)+
                    '</li>';
            }

            result+='</ul></details>';
        }

        result+=
            '<p style="font-size:11px;color:#64748b">'+
            'Сивата щриховка означава липса на данни '+
            'или неустановен материал. Цветната щриховка '+
            'означава смесено описание на скалите. '+
            'Белите участъци в колоната за циментация '+
            'означават документирана липса на циментация.'+
            '</p>';

        if (model.depth===null) {

            result+=
                '<p style="font-size:12px">'+
                'Мащабът достига до най-дълбокия '+
                'документиран интервал. Общата дълбочина '+
                'не е установена.</p>';
        }

        if (model.depthConflict) {

            result+=
                '<p style="color:#92400e">'+
                'Наличен интервал надхвърля записаната '+
                'обща дълбочина. Стойностите са запазени '+
                'според източника.</p>';
        }

        if (approximateFound) {

            result+=
                '<p style="font-size:12px;color:#92400e">'+
                'Прекъснатите контури обозначават '+
                'приблизително определени граници.</p>';
        }

        if (overlappingFound) {

            result+=
                '<p style="font-size:12px;color:#64748b">'+
                'Припокриващите се документални интервали '+
                'са представени успоредно, без сливане.</p>';
        }

        if (model.excludedIntervals) {

            result+=
                '<p style="font-size:11px;color:#64748b">'+
                'Интервали с невалидни граници или '+
                'непотвърдена пространствена приложимост '+
                'не са нанесени в графиката.</p>';
        }

        return result+'</section>';
    }


    // SONDI_UNIFIED_GRAPHIC_MODEL_V3

    function renderPassport(result) {

        if (!result) return "";

        const kinds=[
            "lithology","drilling","casing",
            "cementation","filters","openHole","intake"
        ];

        const groups=[];

        function signature(row) {

            return JSON.stringify([
                row.from,row.to,row.material,
                row.diameter,row.innerDiameter,
                row.cemented,row.approximate,
                row.depthReference
            ]);
        }

        function references(model) {

            const values=new Set();

            for(const kind of kinds){

                for(const row of model[kind]){

                    if(row.depthReference){
                        values.add(row.depthReference);
                    }
                }
            }

            return values;
        }

        function compatible(a,b) {

            if(
                a.depth!==null &&
                b.depth!==null &&
                a.depth!==b.depth
            ) return false;

            if(
                a.depth===null &&
                b.depth===null &&
                a.scaleDepth!==b.scaleDepth
            ) return false;

            const refA=references(a);
            const refB=references(b);

            if(refA.size && refB.size){

                if(
                    refA.size!==refB.size ||
                    [...refA].some(
                        value=>!refB.has(value)
                    )
                ) return false;
            }

            for(const kind of kinds){

                for(const left of a[kind]){

                    for(const right of b[kind]){

                        if(
                            signature(left)===
                            signature(right)
                        ) continue;

                        const overlaps=
                            left.from<right.to &&
                            right.from<left.to;

                        if(!overlaps) continue;

                        // Different overlapping source
                        // intervals remain separate.

                        return false;
                    }
                }
            }

            return true;
        }

        function merge(a,b) {

            const model={
                ...a,
                depth:a.depth??b.depth,
                excludedIntervals:
                    a.excludedIntervals+
                    b.excludedIntervals
            };

            let maximum=0;

            for(const kind of kinds){

                const unique=new Map();

                for(
                    const row of
                    [...a[kind],...b[kind]]
                ){

                    const key=signature(row);

                    if(!unique.has(key)){
                        unique.set(key,row);
                    }
                }

                model[kind]=[...unique.values()]
                    .sort(
                        (x,y)=>x.from-y.from||
                            x.to-y.to
                    );

                for(const row of model[kind]){

                    maximum=Math.max(
                        maximum,row.to
                    );
                }
            }

            model.documentedMaximum=maximum;

            model.scaleDepth=Math.max(
                model.depth||0,maximum
            );

            model.hasProfile=maximum>0;

            model.depthConflict=
                model.depth!==null &&
                maximum>model.depth;

            return model;
        }

        function add(data,title) {

            if(!data) return;

            const model=collect(data);

            if(!model.hasProfile) return;

            const possible=groups.filter(
                group=>compatible(
                    group.model,model
                )
            );

            // Do not arbitrarily choose between
            // multiple conflicting profiles.

            if(possible.length===1){

                const target=possible[0];

                target.model=merge(
                    target.model,model
                );

                target.title="Графичен профил";

                return;
            }

            groups.push({
                title,model
            });
        }

        add(
            result.research,
            "Графичен профил"
        );

        for(
            const section
            of result.mineralTechnical?.sections||[]
        ){

            add(
                section.data,
                "Допълнителен документален профил"
            );
        }

        return groups.map(
            group=>render(
                null,
                group.title,
                group.model
            )
        ).join("");
    }

    window.sondiBoreholeProfile = Object.freeze({
        collect,
        render,
        renderPassport
    });

})();

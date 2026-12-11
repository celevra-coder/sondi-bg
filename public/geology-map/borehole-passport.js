
/* SONDI_PROFESSIONAL_PASSPORT_V4 */

(function () {
    "use strict";

    const labels = {"total_mineralization_mg_l": "Обща минерализация (мг/л)", "ph": "pH", "fluoride_mg_l": "Флуориди (мг/л)", "silicic_acid_mg_l": "Силициева киселина (мг/л)", "bicarbonate_mg_l": "Хидрогенкарбонати (мг/л)", "carbonate_mg_l": "Карбонати (мг/л)", "sodium_mg_l": "Натрий (мг/л)", "calcium_mg_l": "Калций (мг/л)", "magnesium_mg_l": "Магнезий (мг/л)", "potassium_mg_l": "Калий (мг/л)", "sulfate_mg_l": "Сулфати (мг/л)", "chloride_mg_l": "Хлориди (мг/л)", "hydrogen_sulfide_mg_l": "Сероводород (мг/л)", "lithium_mg_l": "Литий (мг/л)", "arsenic_mg_l": "Арсен (мг/л)", "carbon_dioxide_mg_l": "Въглероден диоксид (мг/л)", "radon_222_bq_l": "Радон-222 (Bq/l)", "sample_temperature_c": "Температура при пробовземане (°C)", "technical_temperature_c": "Техническа температура (°C)", "temperature_c": "Температура (°C)", "documented_facility_temperature_c": "Температура на съоръжението (°C)", "documented_temperature_c": "Документирана температура (°C)", "resource_temperature_c": "Температура на ресурса (°C)", "depth_m": "Дълбочина (м)", "documented_total_depth_m": "Документирана обща дълбочина (м)", "construction_year": "Година на изграждане", "construction_start_date": "Начало на изграждането", "construction_completion_date": "Завършване на изграждането", "drilling_period": "Период на сондиране", "operation_start_year": "Начало на експлоатацията", "recapture_year": "Година на реконструкция на каптажа", "recapture_period": "Период на реконструкция на каптажа", "capture_year": "Година на изграждане на каптажа", "capture_depth_m": "Дълбочина на каптажа (м)", "capture_shaft_depth_m": "Дълбочина на шахтата (м)", "capture_shaft_diameter_m": "Диаметър на шахтата (м)", "capture_inner_diameter_m": "Вътрешен диаметър (м)", "capture_outer_diameter_m": "Външен диаметър (м)", "capture_structure_type": "Тип на конструкцията на каптажа", "capture_structure": "Структура на каптажа", "capture_type": "Тип на каптажа", "capture_note": "Бележка за каптажа", "capture_depth_scope": "Обхват на данните за дълбочината", "technical_possible_discharge_l_s": "Технически възможен дебит (л/сек)", "documented_facility_discharge_l_s": "Документиран дебит на съоръжението (л/сек)", "documented_flow_l_s": "Документиран дебит (л/сек)", "discharge_l_s": "Дебит (л/сек)", "reported_discharge_lps": "Посочен дебит (л/сек)", "sample_discharge_l_s": "Дебит при пробовземане (л/сек)", "facility_resource_l_s": "Ресурс на съоръжението (л/сек)", "exploitation_resource_l_s": "Експлоатационен ресурс (л/сек)", "permitted_average_discharge_l_s": "Разрешен среден дебит (л/сек)", "permitted_average_abstraction_l_s": "Разрешено средно водовземане (л/сек)", "permit_allowed_abstraction_l_s": "Разрешено водовземане (л/сек)", "static_water_level_depth_m": "Дълбочина на статичното водно ниво (м)", "static_water_level_elevation_m": "Кота на статичното водно ниво (м)", "static_water_level_m_below_ground": "Статично водно ниво под терена (м)", "allowable_dynamic_water_level_elevation_m": "Допустима кота на динамичното ниво (м)", "allowable_dynamic_water_level_depth_m": "Допустима дълбочина на динамичното ниво (м)", "allowable_drawdown_m": "Допустимо понижение (м)", "pump_installation_depth_m": "Дълбочина на помпата (м)", "pump_installation_elevation_m": "Кота на помпата (м)", "terrain_elevation_m": "Кота на терена (м)", "wellhead_elevation_m": "Кота на устието (м)", "self_flow_elevation_m": "Кота на самоизлива (м)", "overflow_elevation_m": "Кота на преливника (м)", "artesian_character": "Артезиански характер", "free_self_flow": "Свободен самоизлив", "flow_regime": "Режим на водния поток", "exploitation_mode": "Режим на експлоатация", "pressure_head_m": "Напор (м)", "collector": "Водоносен колектор", "aquifer_collector": "Водоносен колектор", "aquifer_material": "Водовмещащ материал", "hydrogeological_conductor": "Хидрогеоложки проводник", "borehole_geology_summary": "Геоложко описание", "geological_profile_note": "Бележка за геоложкия разрез", "geological_structure_note": "Геоложка структура", "well_construction_note": "Бележка за конструкцията", "construction_note": "Конструктивна бележка", "filter_interval_m": "Филтров интервал (м)", "open_hole_from_m": "Открит ствол от (м)", "open_hole_to_m": "Открит ствол до (м)", "water_intake_interval_m": "Водоприемен интервал (м)", "water_bearing_interval_m": "Водоносен интервал (м)", "fresh_water_isolation_note": "Изолация на пресни води", "geothermal_gradient_c_per_m": "Геотермален градиент (°C/м)", "water_type": "Вид на водата", "potable_status": "Документиран статус за питейна употреба", "chemistry_sample_date": "Дата на водната проба", "chemistry_sample_protocol": "Протокол на водната проба", "mh_certificate_no": "Номер на сертификата", "mh_certificate_date": "Дата на сертификата", "mh_balneological_assessment_no": "Номер на балнеологичната оценка", "mh_balneological_assessment_date": "Дата на балнеологичната оценка", "verified_source": "Проверен документален източник", "verified_source_url": "Адрес на проверения източник", "technical_source": "Технически източник", "official_technical_source": "Официален технически източник", "source_id": "Идентификатор на източника", "source_note": "Бележка към източника", "source_type": "Вид на източника", "resource_reassessment_year": "Година за преоценка", "soz_order": "Заповед за санитарно-охранителна зона", "total_depth_m": "Обща дълбочина (м)", "temperature_class": "Температурен клас", "technical_possible_flow_l_s": "Технически възможен дебит (л/сек)", "technical_flow_l_s": "Технически дебит (л/сек)", "technical_discharge_lps": "Технически дебит (л/сек)", "approved_resource_l_s": "Утвърден ресурс (л/сек)", "mineralization_mg_l": "Минерализация (мг/л)", "allowable_drawdown_raw": "Допустимо понижение според регистъра", "pressure_level_raw": "Напорно ниво според регистъра", "static_level_raw": "Статично ниво според регистъра", "dynamic_level_raw": "Динамично ниво според регистъра", "static_water_level_m": "Статично водно ниво (м)", "dynamic_water_level_m": "Динамично водно ниво (м)", "from_m": "От (м)", "to_m": "До (м)", "depth_from_m": "От (м)", "depth_to_m": "До (м)", "diameter_mm": "Диаметър (мм)", "casing_diameter_mm": "Диаметър (мм)", "internal_diameter_mm": "Вътрешен диаметър (мм)", "annular_cementation": "Циментация", "cemented": "Циментация", "description": "Описание", "description_bg": "Описание", "material": "Материал", "material_original": "Материал според документа", "material_normalized": "Скален материал", "expected_material_bg": "Скален материал", "age": "Геоложка възраст", "source_reference": "Документална референция", "source_ids": "Идентификатори на източниците", "source_date": "Дата на източника", "source_url": "Документален източник", "source_row": "Ред в изходния регистър", "coordinate_status": "Статус на координатите", "coordinate_accuracy": "Точност на координатите", "coordinate_precision_scope": "Обхват на координатната точност", "coordinate_resolution_method": "Метод на определяне на координатите", "coordinate_note": "Бележка за координатите", "current_deposit_name": "Наименование на находището", "official_facility_name": "Официално наименование", "official_registration_number": "Официален регистрационен номер", "official_registry_number": "Официален регистров номер", "registration_number": "Регистрационен номер", "registry_number": "Регистров номер", "facility_status_label": "Състояние на съоръжението", "current_operational_status": "Експлоатационен статус", "elapsed_minutes": "Изминало време (мин)", "minutes_after_pump_stop": "Време след спиране (мин)", "drawdown_m": "Понижение (м)", "recovery_rise_m": "Възстановяване (м)", "water_level_depth_m": "Водно ниво (м)", "dynamic_water_level_depth_m": "Дълбочина на динамичното водно ниво (м)", "source_pdf_page": "Страница на документа", "source_pdf_pages": "Страници на документа", "date": "Дата", "period": "Период", "status": "Статус", "note": "Бележка", "note_bg": "Бележка", "documented_borehole_construction": "Документирана конструкция", "casing_intervals": "Обсадни тръби и циментация", "drilling_diameter_intervals": "Диаметри на сондиране", "borehole_geology_intervals": "Литоложки интервали", "documented_lithology": "Документиран литоложки разрез", "interval_id": "Идентификатор на интервала", "evidence_scope": "Обхват на доказателството", "verification_status": "Статус на проверката", "graphical_approximation": "Графично приближение", "boundary_precision": "Точност на границите", "interpretation_only": "Само интерпретация", "construction": "Конструктивни интервали", "borehole_construction": "Конструкция на сондажа", "filter_intervals": "Филтрови интервали", "filter_intervals_m": "Филтрови интервали (м)", "cementation_intervals": "Циментация", "open_hole_intervals": "Интервали на открития ствол", "documented_open_hole": "Документиран открит ствол", "external_diameter_mm": "Външен диаметър (мм)", "original_description": "Оригинално описание", "type": "Тип", "interval_type": "Тип на интервала", "historical_water_observations": "Исторически наблюдения на водата", "historical_observations": "Исторически наблюдения", "original_evidence": "Оригинални документални характеристики", "water_observations": "Наблюдения на водата", "reported_flow_l_s": "Посочен дебит (л/сек)", "discharge_lps": "Дебит (л/сек)", "flow_l_s": "Дебит (л/сек)", "discharge_range_l_s": "Диапазон на дебита (л/сек)", "temperature_measurement_location": "Място на измерване на температурата", "flow_measurement_type": "Вид на измерването на дебита", "historical_observation": "Историческо наблюдение", "flow_values_additive": "Дебитите могат да се сумират", "is_lithological_interval": "Литоложки интервал", "source_verification_status": "Статус на проверката на източника", "independence_status": "Независимост на измерванията", "evidence_type": "Вид на доказателството", "interval_role": "Роля на интервала", "needs_spatial_review": "Необходима пространствена проверка", "borehole_id": "Идентификатор на сондажа", "original_borehole_id": "Оригинален идентификатор на сондажа", "record_id": "Идентификатор на документалния запис", "measurement_document_year": "Година на документа", "year": "Година", "current_discharge_verified": "Потвърден текущ дебит", "current_discharge_assumed": "Предполагаем текущ дебит", "mineral_resource_register": "Регистър на минералните ресурси", "coordinate_resolution_source_url": "Източник на координатите", "mineral_hydrothermal_research": "Хидротермални характеристики", "mineral_research_separate_from_lithology": "Минерални данни отделно от литологията", "source_property_reference": "Референция към изходното поле", "composite_resource_l_s": "Общ ресурс на съоръженията (л/сек)", "composite_technical_temperature_c": "Температура за общия ресурс (°C)", "composite_self_flow_elevation_m": "Обща кота на самоизлива (м)", "coordinate_source_url": "Източник на координатите", "allowable_water_level_depth_m": "Допустима дълбочина на водното ниво (м)", "observations": "Наблюдения", "hydraulic_intervals": "Хидравлични интервали", "bddr_permit_reference": "Документална референция към разрешително", "deposit_regional_mineral_context": "Регионален контекст на находището", "temperature_context": "Контекст на температурните данни", "groundwater_discharge": "Дебит и водни нива", "water_temperature": "Температура на водата", "casing_from_m": "Обсадна тръба от (м)", "casing_to_m": "Обсадна тръба до (м)", "structural_intervals": "Структурни интервали", "regional_range_c": "Регионален температурен диапазон (°C)", "approx_min": "Приблизителен минимум", "approx_max": "Приблизителен максимум", "collector_interval_m": "Интервал на колектора (м)", "capture_column_depth_m": "Дълбочина на каптажната колона (м)", "water_level_depth_from_top_m": "Дълбочина на водното ниво от горната референтна точка (м)", "combined_resource_l_s": "Комбиниран ресурс (л/сек)", "combined_resource_temperature_c": "Температура на комбинирания ресурс (°C)", "soz_coordinate_source_url": "Координатен източник от санитарно-охранителната зона", "granite_top_m": "Горна граница на гранита (м)", "observed_discharge_range_l_s": "Наблюдаван диапазон на дебита (л/сек)", "original_recovery_rise_m": "Възстановяване според документа (м)", "arithmetic_recovery_rise_m": "Аритметично изчислено възстановяване (м)", "difference_m": "Разлика (м)", "source_value_preserved": "Оригиналната стойност е запазена", "water_inflow_depth_inferred": "Интерпретирана дълбочина на водопритока", "current_temperature_assumed": "Предполагаема текуща температура", "sampled_temperature_c": "Температура при пробовземане (°C)", "intake_intervals": "Водоприемни интервали", "planned_depth_m": "Проектна дълбочина (м)", "open_hole_diameter_mm": "Диаметър на открития ствол (мм)", "technical_resource_temperature_c": "Температура за техническия ресурс (°C)", "drilled_site_elevation_m": "Кота на сондажната площадка (м)", "perforated_from_m": "Перфорация от (м)", "perforated_to_m": "Перфорация до (м)", "filter_column_from_m": "Филтрова колона от (м)", "filter_column_to_m": "Филтрова колона до (м)", "filter_from_m": "Филтър от (м)", "filter_to_m": "Филтър до (м)", "documented_depth_m": "Документирана дълбочина (м)", "original_manifest_field": "Изходно документално поле", "historical_context_note": "Уточнение за историческите данни", "construction_context_note": "Уточнение за конструктивните данни", "reported_temperature_c": "Посочена температура (°C)", "reported_discharge_l_s": "Посочен дебит (л/сек)", "flow_lps": "Дебит (л/сек)", "depth_interval_m": "Дълбочинен интервал (м)", "interval_m": "Интервал (м)", "depth_range_m": "Дълбочинен диапазон (м)", "water_inflow_interval_m": "Интервал на водопритока (м)", "water_inflow_from_m": "Водоприток от (м)", "water_inflow_to_m": "Водоприток до (м)", "inflow_from_m": "Водоприток от (м)", "inflow_to_m": "Водоприток до (м)", "interval_from_m": "Интервал от (м)", "interval_to_m": "Интервал до (м)", "water_temperature_c": "Температура на водата (°C)", "water_discharge_l_s": "Дебит на водата (л/сек)", "water_flow_l_s": "Дебит на водата (л/сек)", "original_value": "Оригинална стойност", "unit": "Мерна единица", "measurement_year": "Година на измерване", "measurement_date": "Дата на измерване", "document_year": "Година на документа", "construction_period": "Период на изграждане", "documented_deposit_temperature_c": "Документирана температура на находището (°C)", "capture_height_m": "Височина на каптажа (м)", "capture_concrete_height_m": "Височина на бетонната част на каптажа (м)", "capture_masonry_height_m": "Височина на зиданата част на каптажа (м)", "capture_drain_length_m": "Дължина на дренажа (м)", "capture_drain_depth_m": "Дълбочина на дренажа (м)", "capture_geology_intervals": "Геоложки интервали на каптажа", "sample_flow_l_s": "Дебит при пробовземане (л/сек)", "fresh_water_intercept_m": "Пресичане на пресни води (м)", "historical_temperature_profile_c": "Исторически температурен профил (°C)", "pumping_test_flow_range_l_s": "Диапазон на дебита при опитно водочерпене (л/сек)", "coordinate_difference_m": "Разлика в координатите (м)", "documented_hydrotechnical_parameters": "Документирани хидротехнически параметри", "static_water_level_observations": "Наблюдения на статичното водно ниво", "historical_operation": "Историческа експлоатация", "temperature_range_c": "Температурен диапазон (°C)", "pumping_test_2025": "Опитно водочерпене през 2025 г.", "test_discharge_is_not_approved_resource": "Опитният дебит не е утвърден ресурс", "official_technical_parameters": "Официални технически параметри", "exact_water_inflow_depths_documented": "Документирани точни дълбочини на водопритока", "pumping_test_observations": "Наблюдения при опитно водочерпене", "observation_year": "Година на наблюдението", "observation_month": "Месец на наблюдението", "first_pumping_test": "Първо опитно водочерпене", "initial_static_water_level_depth_m": "Начална дълбочина на статичното водно ниво (м)", "water_level_recovery": "Възстановяване на водното ниво", "water_level_at_pump_stop_m": "Водно ниво при спиране на помпата (м)", "source_qa": "Уточнения към документалните данни", "source_discrepancies": "Несъответствия в документа", "second_pumping_test": "Второ опитно водочерпене", "drawdown_reference_level_m": "Референтно ниво за понижението (м)", "additional_control_measurements": "Допълнителни контролни измервания", "approved_resource_inferred": "Интерпретиран утвърден ресурс", "report_conclusions": "Заключения на доклада", "construction_is_not_water_inflow_evidence": "Конструкцията не доказва водоприток", "historical_initial_self_flow_l_s": "Исторически начален самоизлив (л/сек)", "historical_initial_temperature_c": "Историческа начална температура (°C)", "artesian_head_above_terrain_m": "Артезиански напор над терена (м)", "open_hole_is_not_documented_inflow_interval": "Откритият ствол не е документиран водоприемен интервал", "shared_facility_temperature_c": "Обща температура за съоръженията (°C)", "shared_facility_discharge_l_s": "Общ дебит за съоръженията (л/сек)", "shared_facility_mineralization_mg_l": "Обща минерализация за съоръженията (мг/л)", "shared_facility_values_not_individual": "Общите стойности не са индивидуални", "historical_temperature_range_c": "Исторически температурен диапазон (°C)", "original_interval_m": "Оригинален интервал (м)", "drilling_intervals": "Интервали на сондиране", "cemented_from_m": "Циментация от (м)", "cemented_to_m": "Циментация до (м)", "cemented_interval_m": "Интервал на циментация", "year_constructed": "Година на изграждане", "lithology": "Литоложки интервали", "source_gaps": "Недокументирани интервали", "source_overlaps": "Припокривания в източниците", "reconstruction_month": "Месец на реконструкцията", "evidence_note_bg": "Бележка към данните", "source_note_bg": "Бележка към документа", "order_number": "Номер на заповедта", "order_date": "Дата на заповедта", "superseded_order": "Отменена заповед", "material_bg": "Скален материал", "type_bg": "Вид", "significance_bg": "Значение", "start_depth_m": "От (м)", "end_depth_m": "До (м)", "top_m": "От (м)", "bottom_m": "До (м)", "observation_bg": "Наблюдение", "hydro_notes_bg": "Хидрогеоложки бележки", "collector_type_bg": "Вид колектор", "structural_control_bg": "Структурен контрол", "chemical_composition": "Химичен състав", "water_chemistry": "Химичен състав", "chemistry": "Химичен състав", "documented_inflow_zones": "Документирани водопритоци", "time": "Час", "duration_minutes": "Продължителност (мин)", "source_title": "Наименование на документа", "source_title_bg": "Наименование на документа", "source_verification_note": "Уточнение към документа", "allowable_dynamic_level_depth_m": "Допустима дълбочина на динамичното ниво (м)", "allowable_dynamic_level_elevation_m": "Допустима кота на динамичното ниво (м)", "approved_exploitation_resource_l_s": "Утвърден експлоатационен ресурс (л/сек)", "anthropogenic": "Антропогенни наслаги", "artificial_fill": "Изкуствен насип", "approximate_location": "Приблизително местоположение", "borehole_type": "Вид на сондажа", "combined_filter_column_diameter_mm": "Диаметър на комбинираната филтрова колона (мм)", "combined_filter_column_from_m": "Начало на комбинираната филтрова колона (м)", "combined_filter_column_to_m": "Край на комбинираната филтрова колона (м)", "conductor_diameter_mm": "Диаметър на направляващата колона (мм)", "conductor_from_m": "Начало на направляващата колона (м)", "conductor_to_m": "Край на направляващата колона (м)", "construction_context": "Уточнения за конструкцията", "date_from": "Начална дата", "date_to": "Крайна дата", "depth_reference": "Референтна точка за дълбочината", "discharge_type": "Вид на дебита", "drilled_year": "Година на сондиране", "dynamic_water_level_elevation_m": "Кота на динамичното водно ниво (м)", "elevation_m": "Надморска височина (м)", "event_bg": "Събитие", "exact_individual_filter_slots": "Точни филтрови отвори", "filter_pattern_filter_m": "Дължина на филтровия участък (м)", "filter_pattern_solid_m": "Дължина на плътния участък (м)", "formation_original": "Геоложка формация според документа", "from_range_m": "Диапазон на горната граница (м)", "to_range_m": "Диапазон на долната граница (м)", "gap_m": "Недокументиран интервал (м)", "overlap_m": "Припокриване (м)", "groundwater_context": "Хидрогеоложки условия", "hydrogeological_role": "Хидрогеоложко значение", "interaction_with_other_borehole_tested": "Изпитана взаимовръзка с друг сондаж", "interpretation_bg": "Интерпретация", "isolation_method_bg": "Метод на изолация", "level_note_bg": "Уточнение за водното ниво", "locality_original": "Местност според документа", "maximum_possible_discharge_tested": "Изпитан максимално възможен дебит", "mineral_water": "Минерална вода", "original_depth_from_m": "Оригинална горна граница (м)", "original_depth_to_m": "Оригинална долна граница (м)", "original_interval": "Оригинален документален интервал", "original_lithology": "Оригинални литоложки данни", "original_material_bg": "Материал според документа", "original_source_intervals": "Интервали според оригиналния източник", "pattern_bg": "Описание на филтровата конструкция", "piezometric_level_depth_m": "Дълбочина на пиезометричното ниво (м)", "production_casing_diameter_mm": "Диаметър на експлоатационната колона (мм)", "production_casing_from_m": "Начало на експлоатационната колона (м)", "production_casing_to_m": "Край на експлоатационната колона (м)", "project_depth_m": "Проектна дълбочина (м)", "rapid_dynamic_level_stabilization_reported": "Отчетено бързо стабилизиране на динамичното ниво", "reason_bg": "Причина", "reason": "Причина", "reference_level_evidence": "Документални данни за референтното ниво", "reference_point": "Референтна точка", "report_note_bg": "Бележка от доклада", "research_limitations": "Ограничения на проучването", "scientific_limitations": "Научни ограничения", "role_bg": "Предназначение", "source_context": "Контекст на документалния източник", "source_documents": "Документални източници", "stopped_early": "Преждевременно прекратено сондиране", "stratigraphy": "Стратиграфия", "stratigraphy_bg": "Стратиграфия", "tested_flow_l_s": "Изпитан дебит (л/сек)", "time_local": "Местно време", "unknown_lithology_intervals": "Интервали с неизвестна литология", "upper_neogene_aquifer_isolated": "Изолиран горнонеогенски водоносен хоризонт", "value_c": "Температура (°C)", "water_inflow_observed": "Наблюдаван водоприток", "water_intake_below_m": "Водоприемна част под (м)", "zone_type": "Вид на зоната", "casing_1_from_m": "Колона 1 – начало (м)", "casing_1_to_m": "Колона 1 – край (м)", "casing_1_diameter_mm": "Колона 1 – диаметър (мм)", "casing_1_cemented": "Колона 1 – циментация", "casing_2_from_m": "Колона 2 – начало (м)", "casing_2_to_m": "Колона 2 – край (м)", "casing_2_diameter_mm": "Колона 2 – диаметър (мм)", "casing_2_cemented": "Колона 2 – циментация", "casing_3_from_m": "Колона 3 – начало (м)", "casing_3_to_m": "Колона 3 – край (м)", "casing_3_diameter_mm": "Колона 3 – диаметър (мм)", "casing_3_cemented": "Колона 3 – циментация"};

    const esc = value => String(value ?? "")
        .replace(/&/g,"&amp;")
        .replace(/</g,"&lt;")
        .replace(/>/g,"&gt;")
        .replace(/"/g,"&quot;")
        .replace(/'/g,"&#39;");

    const hiddenKey = /^(?:id|ID|borehole_id|mineral_id|facility_id|national_borehole_id|previous_mineral_id|original_borehole_id|record_id|interval_id|intake_id|source_id|source_ids|origin|schema_version|identityStatus|evidence_level|evidence_type|evidence_scope|verification_status|source_verification_status|drilling_intervals_qa|casing_intervals_qa|coordinate_status|coordinate_accuracy|mapped_status|depth_status|ownership_match_level|coordinate_precision_scope|precision_scope|independence_status|match_quality|original_manifest_field|source_property_reference|source_row|source_sheet|national_register_row|coordinate_source_column|region_code|matched_rows)$/i;

    const privateKey = /holder|owner_name|personal|phone|email|address|password|token|secret|local_path|local_file|source_file/i;

    const internalValue = /^(?:OFFICIAL_EXACT|USER_FIELD_EXACT|UNVERIFIED|UNSPECIFIED|TO_RESEARCH|EXPLICIT_IDENTITY_LINK|REGISTRY_ONLY|FACILITY_APPROX|FACILITY_APPROXIMATE|PARCEL_APPROX|DOCUMENTARY_PROVENANCE_PRESERVED|VERIFIED_VISUAL|VERIFIED_TEXT_TITLE_VISUAL|VISUALLY_VERIFIED|FULLY_TRANSCRIBED)$/i;

    const scientificNotes = {
        needs_spatial_review:
            "Местоположението на документалното наблюдение не е окончателно потвърдено.",
        interpretation_only:
            "Данните представляват интерпретация, а не пряко измерване.",
        historical_observation:
            "Исторически данни; не са потвърдени текущи експлоатационни показатели.",
        construction_is_not_water_inflow_evidence:
            "Конструкцията на сондажа сама по себе си не доказва водоприток.",
        test_discharge_is_not_approved_resource:
            "Дебитът при опитно водочерпене не е утвърден експлоатационен ресурс.",
        shared_facility_values_not_individual:
            "Посочените стойности са общи за група съоръжения, а не индивидуални.",
        open_hole_is_not_documented_inflow_interval:
            "Откритият ствол не е доказан водоприемен интервал.",
        current_temperature_assumed:
            "Текущата температура е приблизителна.",
        current_discharge_assumed:
            "Текущият дебит е приблизителен.",
        water_inflow_depth_inferred:
            "Дълбочината на водопритока е интерпретирана.",
        approved_resource_inferred:
            "Посоченият ресурс е интерпретиран, а не официално утвърден."
    };

    const translations = {
        mineral_thermal:"Минерална термална вода",
        documented_structural_zone:"Документирана структурна зона",
        "before September 2025 reconstruction":
            "Преди реконструкцията през септември 2025 г.",
        "upper edge of borehole chamber":
            "Горен ръб на сондажната шахта",
        "Arithmetic relationship of published table values":
            "Аритметична зависимост между публикуваните таблични стойности",
        "Arithmetic relationship of published tables values":
            "Аритметична зависимост между публикуваните таблични стойности",
        documented_structural_zone:
            "Документирана структурна зона",
        not_assessed:"Няма оценка",
        not_classified:"Не е определено",
        not_classified_from_lithology:
            "Видът на водата не е определен от литоложките данни",
        artesian_self_flow:"Артезиански самоизлив",
        pumped_operation:"Експлоатация чрез изпомпване",
        self_flow_documented:"Документиран самоизлив",
        mineral_water_borehole:"Минерален сондаж",
        shaft_well:"Шахтов кладенец",
        filter_interval:"Филтров интервал",
        combined_filter_casing:"Комбинирана филтрова колона",
        documented:"Документирано",
        documented_construction:"Документирана конструкция",
        pumped:"Чрез изпомпване",
        pumping:"Изпомпване",
        self_flow:"Самоизлив",
        artesian:"Артезиански",
        active:"Действащ",
        inactive:"Неактивен",
        unknown:"Неизвестно",
        not_documented:"Няма документални данни",
        not_assumed:"Не е установено",
        borehole:"Сондаж",
        well:"Кладенец",
        spring:"Извор",
        capture:"Каптаж",
        trial_pit:"Проучвателен шурф",
        mineral:"Минерална вода",
        thermal:"Термална вода",
        groundwater:"Подземна вода",
        clay:"Глина",
        sand:"Пясък",
        sandstone:"Пясъчник",
        gravel:"Чакъл",
        limestone:"Варовик",
        dolomite:"Доломит",
        marl:"Мергел",
        granite:"Гранит",
        gneiss:"Гнайс",
        schist:"Шисти",
        basalt:"Базалт",
        "Drilling diameter 153.30-489.40 m verified as 150 mm.":
            "Диаметърът на сондиране от 153,30 до 489,40 м е проверен и е 150 мм."
    };

    const additionalInternalFields = new Set(["zone_type","original_value_preserved","alias_ids", "status", "mineral_research_separate_from_lithology", "mineral_data_separate_from_lithology", "confidence", "continuation_pending", "derived_uncontested_segment", "evidence_level_normalization", "evidence_level_original", "evidence_normalization", "formation_verification_status", "independent_confirmation", "interval_status", "lateral_transfer_automatically_authorized", "linked_mineral_facility_id", "mineral_water_registry_modified", "missing_values_policy", "normalization_status", "original_extraction_evidence_level", "original_interval_index", "original_source_id", "provenance_intake_id", "research_origin", "runtime_classification_origin", "runtime_origin", "segment_is_original_contact", "shared_boundary_id", "source_interval_id", "source_discrepancy_count", "total_observation_rows", "transcription_status", "mineral_research_separate_from_lithology"]);

    function allowedKey(key) {
        return !additionalInternalFields.has(key)
            && !hiddenKey.test(key)
            && !privateKey.test(key);
    }

    function labelFor(key, extra = {}) {

        const label = labels[key] || extra[key];

        if (
            typeof label !== "string" ||
            /\?/.test(label) ||
            !/[\u0400-\u04ff]/.test(label) &&
                !["pH"].includes(label)
        ) return "";

        return label;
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

    function valueText(value) {

        if (value === true) return "Да";
        if (value === false) return "Не";

        if (typeof value === "number") {

            return Number.isFinite(value)
                ? value.toLocaleString("bg-BG",{
                    maximumFractionDigits:10
                })
                : "";
        }

        if (typeof value !== "string") return "";

        let text = value.trim();

        if (!text) return "";

        if (
            internalValue.test(text) ||
            /^(?:deep_borehole_exact|documented_construction|documented)$/i.test(text) ||
            /\?{2,}/.test(text) ||
            /(?:^|[\s"'])[A-Za-z]:[\\/]/.test(text) ||
            /file:\/\/|\/Users\/|\/home\//i.test(text) ||
            /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/.test(text) ||
            /(?:\+359|00359)\s*[\d\s-]{8,}/.test(text)
        ) return "";

        if (Object.hasOwn(translations,text)) {
            return translations[text];
        }

        if (Object.hasOwn(
            translations,text.toLowerCase()
        )) {
            return translations[text.toLowerCase()];
        }

        text = text
            .replace(/\bprinted report\s*/gi,"печатен доклад, ")
            .replace(/\bPDF\s+pages?\s*/gi,"стр. ")
            .replace(/\bprinted pages?\s*/gi,"стр. ")
            .replace(/\bTables?\s*/gi,"табл. ")
            .replace(/\bPages?\s*/gi,"стр. ")
            .replace(/\bl\/s\b/gi,"л/сек")
            .replace(/\bmm\b/g,"мм")
            .replace(/(\d)\s*m\b/g,"$1 м");

        // Suppress raw machine codes, not official
        // registration numbers or chemical symbols.

        if (
            /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+$/.test(text)
            || /^mw_[a-f0-9]+$/i.test(text)
        ) return "";


        if (
            /^(?:site_specific|site_specific_documentary_reference)$/i.test(text)
        ) return "";

        // Translate recognized scientific values first.
        // Never expose unknown machine classifications
        // as ordinary public descriptions.

        if (
            /^[a-z][a-z0-9]*(?:_[a-z0-9]+)+$/.test(text)
        ) return "";


        const exactPublicTerms={
            not_assessed:"Не е оценено",
            not_classified:"Не е класифицирано",
            not_classified_from_lithology:
                "Видът на водата не е определен от литологията",
            PUMPING:"Чрез изпомпване",
            SELF_FLOW:"Самоизлив",
            self_flow:"Самоизлив",
            ARTESIAN:"Артезиански режим",
            mineral_thermal:"Минерална термална вода",
            groundwater:"Подземна вода",
            "MH balneological assessment":
                "Балнеологична оценка на Министерството на здравеопазването"
        };

        if(text==="site_specific"){
            return "";
        }

        return sondiExactLithologyTranslations[text]
            || exactPublicTerms[text]
            || text;

    }

    function sourceLink(value) {

        try {

            const url = new URL(value);

            if (
                !["https:","http:"].includes(url.protocol)
                || url.username
                || url.password
                || /token=|password=|secret=|api_key=/i.test(url.search)
            ) return "";

            return '<a href="'+esc(url.href)+'" '+
                'target="_blank" rel="noopener noreferrer">'+
                'Отвори документа</a>';

        } catch (_) {
            return "";
        }
    }

    function context() {

        return {
            sources:new Map(),
            notes:new Set(),
            rendered:new Set(),
            unknown:new Set()
        };
    }

    function collectSource(key,value,ctx) {

        if (
            /^(?:source_id|source_ids)$/i.test(key)
        ) return true;

        if (
            /^(?:source_reference|source_pdf_page|source_pdf_pages|source_title|source_title_bg|source_url|source)$/i.test(key)
            || /source_url$/i.test(key)
        ) {

            for (const item of (
                Array.isArray(value)?value:[value]
            )) {

                if (typeof item === "object") continue;

                const isUrl =
                    typeof item === "string" &&
                    /^https?:\/\//i.test(item);

                const content = isUrl
                    ? sourceLink(item)
                    : esc(valueText(item));

                if (content) {

                    ctx.sources.set(
                        String(item),
                        content
                    );
                }
            }

            return true;
        }

        return false;
    }

    function scalar(value,key,ctx) {

        if (
            typeof value === "string"
            && /^https?:\/\//i.test(value)
        ) return sourceLink(value);

        let text = valueText(value);

        text = text.replace(
            /Arithmetic relationship of published (?:table|tables|табл\.) values/gi,
            "Аритметична зависимост между публикуваните таблични стойности"
        );


        if (!text) return "";

        // Preserve internationally used scientific
        // symbols and official codes. Do not invent
        // translations of unidentified prose.

        return esc(text);
    }

    function preparedEntries(obj,extra,ctx) {

        const result = [];

        for (const [key,value] of Object.entries(obj)) {

            if (collectSource(key,value,ctx)) continue;

            if (!allowedKey(key)) continue;

            if (Object.hasOwn(scientificNotes,key)) {

                if (value === true) {
                    ctx.notes.add(scientificNotes[key]);
                }

                continue;
            }

            if (
                key === "flow_values_additive"
                && value === false
            ) {
                ctx.notes.add(
                    "Посочените дебити не трябва да се сумират."
                );
                continue;
            }

            if (
                key === "exact_water_inflow_depths_documented"
                && value === false
            ) {
                ctx.notes.add(
                    "Точните дълбочини на водопритоците не са документирани."
                );
                continue;
            }

            if (key === "is_lithological_interval") {
                continue;
            }

            if (
                value === null ||
                value === undefined ||
                value === ""
            ) continue;

            const label = labelFor(key,extra);

            if (!label) {

                ctx.unknown.add(key);
                continue;
            }

            if (
                typeof value !== "object" &&
                valueText(value)==="" &&
                !(
                    typeof value==="string" &&
                    (value.toLowerCase().startsWith("https://") || value.toLowerCase().startsWith("http://"))
                )
            ) continue;

            result.push([key,label,value]);
        }

        return result;
    }

    function section(title,body,expanded=false) {

        if (!body) return "";

        return '<details class="sondi-passport-detail"'+
            (expanded?' open':'')+'>'+
            '<summary>'+esc(title)+'</summary>'+
            '<div class="sondi-passport-detail-body">'+
            body+'</div></details>';
    }

    function canonicalField(key) {

        const map = {
            depth_from_m:"from_m",
            start_depth_m:"from_m",
            top_m:"from_m",
            depth_to_m:"to_m",
            end_depth_m:"to_m",
            bottom_m:"to_m",
            casing_diameter_mm:"diameter_mm",
            annular_cementation:"cemented",
            expected_material_bg:"material_bg"
        };

        return map[key] || key;
    }

    function table(rows,extra,ctx) {

        const columns = new Map();

        const normalized = rows.map(row=>{

            const cells = new Map();

            for (
                const [key,label,value]
                of preparedEntries(row,extra,ctx)
            ) {

                const canonical = canonicalField(key);

                let column = canonical;

                if (
                    cells.has(canonical) &&
                    JSON.stringify(cells.get(canonical))
                        !== JSON.stringify(value)
                ) {
                    column = key;
                }

                if (!columns.has(column)) {

                    columns.set(
                        column,
                        labelFor(column,extra)||label
                    );
                }

                cells.set(column,value);
            }

            return cells;
        });

        if (!columns.size) return "";

        const priority = [
            "from_m","to_m",
            "material_bg",
            "diameter_mm",
            "internal_diameter_mm",
            "external_diameter_mm",
            "cemented",
            "date","time","elapsed_minutes",
            "discharge_l_s","temperature_c",
            "water_level_depth_m","drawdown_m"
        ];

        const keys = [...columns.keys()].sort((a,b)=>{

            const x = priority.indexOf(a);
            const y = priority.indexOf(b);

            return (x<0?999:x)-(y<0?999:y);
        });

        const rendered = normalized.map(row=>{

            const values = keys.map(key=>
                row.has(key)
                    ? render(row.get(key),extra,ctx,key)
                    : ""
            );

            if (!values.some(Boolean)) return "";

            return "<tr>"+values.map(value=>
                "<td>"+(value||"—")+"</td>"
            ).join("")+"</tr>";

        }).filter(Boolean);

        const uniqueRows = [...new Set(rendered)];

        if (!uniqueRows.length) return "";

        return '<div class="sondi-passport-table-scroll">'+
            '<table class="sondi-passport-table">'+
            '<thead><tr>'+
            keys.map(key=>
                '<th scope="col">'+esc(columns.get(key))+'</th>'
            ).join("")+
            '</tr></thead><tbody>'+
            uniqueRows.join("")+
            '</tbody></table></div>';
    }

    function render(value,extra={},ctx=context(),key="") {

        if (
            value === null ||
            value === undefined ||
            value === ""
        ) return "";


        if (Array.isArray(value)) {

            if (!value.length) return "";

            if (
                /(?:range|interval)_/.test(key) &&
                value.length===2 &&
                value.every(v=>
                    typeof v==="number" &&
                    Number.isFinite(v)
                )
            ) {

                return esc(
                    valueText(value[0])+
                    "–"+
                    valueText(value[1])
                );
            }


            if (value.every(item=>
                item && typeof item==="object"
                && !Array.isArray(item)
            )) {

                return table(value,extra,ctx);
            }

            return value
                .map(item=>render(item,extra,ctx,key))
                .filter(Boolean)
                .join(" · ");
        }

        if (typeof value==="object") {

            let body = "";
            let rows = "";

            for (
                const [field,label,item]
                of preparedEntries(value,extra,ctx)
            ) {

                const rendered = render(
                    item,extra,ctx,field
                );

                if (!rendered) continue;

                if (
                    typeof item === "object" &&
                    item !== null &&
                    !Array.isArray(item)
                    || Array.isArray(item) &&
                    item.some(v=>
                        v && typeof v==="object"
                    )
                ) {

                    body += section(label,rendered);

                } else {

                    rows += '<div><dt>'+esc(label)+
                        '</dt><dd>'+rendered+
                        '</dd></div>';
                }
            }

            return (
                rows
                    ? '<dl class="sondi-passport-registry">'+
                        rows+'</dl>'
                    : ""
            )+body;
        }

        return scalar(value,key,ctx);
    }

    function uniqueSection(title,body,ctx,expanded=false) {

        if (!body) return "";

        const fingerprint = body
            .replace(/\s+/g," ")
            .trim();

        if (ctx.rendered.has(fingerprint)) return "";

        ctx.rendered.add(fingerprint);

        return section(title,body,expanded);
    }


    function footer(ctx) {

        let html="";

        const notes=[...ctx.notes];

        const normalizedNotes=notes.filter(note=>{

            if (
                note===
                "Наблюдаваният дебит не е утвърден експлоатационен ресурс."
                && notes.includes(
                    "Дебитът при опитно водочерпене не е утвърден експлоатационен ресурс."
                )
            ) return false;

            return true;
        });

        if (normalizedNotes.length) {

            html+=section(
                "Важни уточнения",
                "<ul>"+normalizedNotes.map(note=>
                    "<li>"+esc(note)+"</li>"
                ).join("")+"</ul>"
            );
        }

        const sources=new Set();
        const pages=new Set();

        for (const [raw,rendered] of ctx.sources) {

            const text=String(raw).trim();

            const match=text.match(
                /^(?:(?:PDF\s+)?pages?\s*|стр\.\s*)?(\d+)(?:\s*[-–]\s*(\d+))?$/i
            );

            if (match) {

                const from=Number(match[1]);
                const to=Number(match[2]||match[1]);

                if (
                    from>0 &&
                    to>=from &&
                    to-from<=1000
                ) {

                    for (
                        let page=from;
                        page<=to;
                        page++
                    ) pages.add(page);

                    continue;
                }
            }

            sources.add(rendered);
        }

        let body="";

        if (sources.size) {

            body+="<ul>"+[...sources].map(item=>
                "<li>"+item+"</li>"
            ).join("")+"</ul>";
        }

        if (pages.size) {

            const ordered=[...pages].sort((a,b)=>a-b);
            const ranges=[];

            let from=ordered[0];
            let to=from;

            for (const page of ordered.slice(1)) {

                if (page===to+1) {

                    to=page;

                }else{

                    ranges.push(
                        from===to
                            ? String(from)
                            : from+"–"+to
                    );

                    from=to=page;
                }
            }

            ranges.push(
                from===to
                    ? String(from)
                    : from+"–"+to
            );

            body+="<p><b>Посочени страници в източниците:</b> "+
                esc(ranges.join(", "))+"</p>";
        }

        html+=section(
            "Документални източници",body
        );

        return html;
    }

    function compact(feature) {

        const p = feature?.properties || {};

        const name = p.name_bg ||
            p.name ||
            p.facility_name ||
            p.facility ||
            "Проучвателен сондаж";

        let html =
            '<div class="sondi-compact-borehole">'+
            '<div style="font-size:16px;font-weight:700;'+
            'margin-bottom:8px;color:#5b3a1f">'+
            esc(name)+'</div>';

        const fields = [
            ["Област",p.oblast],
            ["Населено място",p.settlement],
            ["Дълбочина (м)",
                p.total_depth_m ?? p.depth_m],
            ["Година на изграждане",
                p.construction_year ??
                p.borehole_construction?.construction_year]
        ];

        for (const [label,value] of fields) {

            const text = valueText(value);

            if (!text) continue;

            html += '<div><b>'+esc(label)+
                ':</b> '+esc(text)+'</div>';
        }

        const coords = p.coordinates || {};

        if (
            coords.latitude != null &&
            coords.longitude != null &&
            Number.isFinite(Number(coords.latitude)) &&
            Number.isFinite(Number(coords.longitude))
        ) {

            html += '<div style="margin-top:5px">'+
                '<b>Координати:</b> '+
                esc(Number(coords.latitude).toFixed(6))+
                ', '+
                esc(Number(coords.longitude).toFixed(6))+
                '</div>';
        }

        return html+'</div>';
    }

    function research(feature,ctx=context(),extra={}) {

        const p = feature?.properties || {};

        let html = "";

        const groups = [
            "lithology",
            "borehole_construction",
            "documented_borehole_construction",
            "documented_hydrotechnical_parameters",
            "structural_intervals",
            "hydraulic_intervals",
            "intake_intervals",
            "groundwater_discharge",
            "water_temperature",
            "collector",
            "water_chemistry",
            "chemical_composition",
            "chemistry",
            "mineral_hydrothermal_research",
            "source_gaps",
            "source_overlaps",
            "hydro_notes_bg"
        ];

        for (const key of groups) {

            const body = render(
                p[key],extra,ctx,key
            );

            html += uniqueSection(
                labelFor(key,extra),
                body,ctx,
                key==="lithology"
            );
        }

        const remaining = {};

        for (const [key,value] of Object.entries(p)) {

            if (groups.includes(key)) continue;

            if (
                ["name","name_bg","coordinates",
                 "oblast","settlement","total_depth_m",
                 "depth_m","facility_type",
                 "feature_type"].includes(key)
            ) continue;

            remaining[key]=value;
        }

        html += uniqueSection(
            "Допълнителни характеристики",
            render(remaining,extra,ctx),
            ctx
        );

        return html;
    }

    function registry(rows,ctx=context()) {

        let html = "";

        const seen = new Set();

        for (const row of rows || []) {

            if (!allowedKey(row.key)) continue;

            if (
                collectSource(
                    row.key,row.value,ctx
                )
            ) continue;

            const label = labelFor(
                row.key,{[row.key]:row.label}
            );

            const value = render(
                row.value,{},ctx,row.key
            );

            if (!label || !value) continue;

            const signature = label+":"+value;

            if (seen.has(signature)) continue;

            seen.add(signature);

            html += '<div><dt>'+esc(label)+
                '</dt><dd>'+value+'</dd></div>';
        }

        return html
            ? '<dl class="sondi-passport-registry">'+
                html+'</dl>'
            : "";
    }


    /* SONDI_UNIFIED_PASSPORT_LAYOUT_V5 */

    function unifiedPassport(result,feature,officialHtml,linkedHtml) {

        const ctx = context();

        const p = feature?.properties || {};
        const r = result.research || {};

        const groups = {
            geology:{},
            construction:{},
            hydro:{},
            historical:{},
            official:{},
            additional:{}
        };

        const groupNames = {
            geology:"Литоложки разрез",
            construction:"Конструкция и циментация",
            hydro:"Хидрогеоложки характеристики",
            historical:"Исторически данни и водочерпене",
            official:"Официални регистри и разрешителни",
            additional:"Други документални характеристики"
        };

        const origins = new Map();

        function stable(value) {

            if (Array.isArray(value)) {
                return "["+value.map(stable).join(",")+"]";
            }

            if (value && typeof value==="object") {

                return "{"+Object.keys(value)
                    .sort()
                    .map(key=>
                        JSON.stringify(key)+":"+stable(value[key])
                    ).join(",")+"}";
            }

            return JSON.stringify(value);
        }


        /* SONDI_CONTENT_CONSOLIDATION_V6 */

        const comparisonAliases = {
            depth_from_m:"from_m",
            start_depth_m:"from_m",
            top_m:"from_m",
            depth_to_m:"to_m",
            end_depth_m:"to_m",
            bottom_m:"to_m",
            casing_diameter_mm:"diameter_mm",
            annular_cementation:"cemented",
            technical_possible_flow_l_s:
                "technical_possible_discharge_l_s",
            allowable_dynamic_level_elevation_m:
                "allowable_dynamic_water_level_elevation_m",
            documented_borehole_construction:
                "borehole_construction"
        };

        function comparable(value) {

            if (Array.isArray(value)) {

                return value.map(comparable);
            }

            if (
                value &&
                typeof value==="object"
            ) {

                const out={};

                for (
                    const [key,item]
                    of Object.entries(value)
                ) {

                    const canonical =
                        comparisonAliases[key] || key;

                    if (
                        item===null ||
                        item===undefined ||
                        item===""
                    ) continue;

                    if (
                        typeof item!=="object" &&
                        valueText(item)===""
                    ) continue;

                    const converted=comparable(item);

                    if (
                        Object.hasOwn(out,canonical)
                        && stable(out[canonical]) !==
                            stable(converted)
                    ) {

                        out[key]=converted;

                    }else{

                        out[canonical]=converted;
                    }
                }

                return out;
            }

            return value;
        }

        function subset(a,b) {

            if (stable(a)===stable(b)) return true;

            if (
                typeof a==="number" &&
                typeof b==="string"
            ) {

                const text=b.trim().replace(",",".");

                if (/^-?\d+(?:\.\d+)?$/.test(text)) {
                    return a===Number(text);
                }
            }

            if (
                typeof b==="number" &&
                typeof a==="string"
            ) return subset(b,a);

            if (
                Array.isArray(a) ||
                Array.isArray(b)
            ) {

                if (
                    !Array.isArray(a) ||
                    !Array.isArray(b)
                ) return false;

                if (a.length>b.length) return false;

                // Require a separate matching row for
                // every original observation.
                const used=new Set();

                for (const row of a) {

                    let found=-1;

                    for (let i=0;i<b.length;i++) {

                        if (
                            !used.has(i) &&
                            subset(row,b[i])
                        ) {

                            found=i;
                            break;
                        }
                    }

                    if (found<0) return false;

                    used.add(found);
                }

                return true;
            }

            if (
                a && b &&
                typeof a==="object" &&
                typeof b==="object"
            ) {

                return Object.entries(a).every(
                    ([key,value])=>
                        Object.hasOwn(b,key) &&
                        subset(value,b[key])
                );
            }

            return false;
        }

        function consolidate(items) {

            const normalized=items.map(
                item=>comparable(item.value)
            );

            return items.filter((item,i)=>{

                return !items.some((other,j)=>{

                    if (i===j) return false;

                    const contained=subset(
                        normalized[i],
                        normalized[j]
                    );

                    if (!contained) return false;

                    const equal=subset(
                        normalized[j],
                        normalized[i]
                    );

                    return !equal || j<i;
                });
            });
        }


        function groupFor(key) {

            if (
                /historical|pumping|recovery|observation|tested_flow|operation_start/i.test(key)
            ) return "historical";

            if (
                /construction|casing|cement|drilling|drilled|filter|perforat|open_hole|conductor|isolation|capture_|project_depth/i.test(key)
            ) return "construction";

            if (
                /litholog|stratigrap|formation|structural_intervals|source_gaps|source_overlaps|artificial_fill|anthropogenic/i.test(key)
            ) return "geology";

            if (
                /official|permit|registry|register|order_|approved_|ownership|resource_reassessment|registration/i.test(key)
            ) return "official";

            if (
                /water|hydro|collector|aquifer|temperature|discharge|flow|drawdown|level|chemistry|chemical|mineralization|fluoride|arsenic|sodium|calcium|magnesium|chloride|sulfate|pump_installation/i.test(key)
            ) return "hydro";

            return "additional";
        }

        const containers = new Set([
            "documented_hydrotechnical_parameters",
            "mineral_hydrothermal_research"
        ]);

        const aliases = {
            documented_borehole_construction:
                "borehole_construction",
            documented_lithology:"lithology",
            lithological_intervals:"lithology",
            borehole_geology_intervals:"lithology",
            technical_possible_flow_l_s:
                "technical_possible_discharge_l_s",
            allowable_dynamic_level_elevation_m:
                "allowable_dynamic_water_level_elevation_m"
        };

        const identityFields = new Set([
            "name","name_bg","facility","facility_name",
            "official_name","official_name_bg",
            "coordinates","latitude","longitude",
            "latitude_raw","longitude_raw",
            "facility_type","facility_kind",
            "settlement","municipality","district","oblast",
            "operational_status","feature_type",
            "coordinate_difference_m"
        ]);

        const headline = [];
        const headlineValues = new Map();

        function scalarCandidate(value) {

            return value !== undefined
                && value !== null
                && value !== ""
                && typeof value !== "object"
                && valueText(value)!=="";
        }

        function headlineMetric(key,label,values,unit="") {

            const value=values.find(scalarCandidate);

            if (value === undefined) return;

            headlineValues.set(key,valueText(value));

            headline.push(
                '<div class="sondi-passport-metric">'+
                '<span>'+esc(label)+'</span>'+
                '<strong>'+esc(valueText(value))+
                (unit?' '+esc(unit):'')+
                '</strong></div>'
            );
        }

        const documented =
            r.documented_hydrotechnical_parameters || {};

        const parameters =
            documented.official_technical_parameters || {};

        const mineralSections =
            result.mineralTechnical?.sections || [];

        function mineralValues(key) {

            return mineralSections
                .map(section=>section.data?.[key])
                .filter(scalarCandidate);
        }

        headlineMetric(
            "total_depth_m","Дълбочина",
            [r.total_depth_m,p.total_depth_m,
             p.depth_m,p.facility_depth_m,
             ...mineralValues("depth_m")],
            "м"
        );

        headlineMetric(
            "technical_resource_temperature_c",
            "Температура за техническия ресурс",
            [
                parameters.technical_resource_temperature_c,
                r.water_temperature?.technical_resource_temperature_c,
                ...mineralValues("technical_resource_temperature_c")
            ],
            "°C"
        );

        if (!headlineValues.has(
            "technical_resource_temperature_c"
        )) {

            headlineMetric(
                "temperature_c","Температура",
                [p.temperature_c,
                 ...mineralValues("temperature_c")],
                "°C"
            );
        }

        headlineMetric(
            "technical_possible_discharge_l_s",
            "Технически възможен дебит",
            [
                parameters.technical_possible_discharge_l_s,
                parameters.technical_possible_flow_l_s,
                r.groundwater_discharge?.technical_possible_flow_l_s,
                p.technical_possible_discharge_l_s,
                p.technical_possible_flow_l_s,
                ...mineralValues("technical_possible_discharge_l_s"),
                ...mineralValues("technical_possible_flow_l_s")
            ],
            "л/сек"
        );

        headlineMetric(
            "operation_start_year",
            "Начало на експлоатацията",
            [documented.operation_start_year,
             r.operation_start_year,
             ...mineralValues("operation_start_year")],
            "г."
        );


        const headlineAliases = {
            technical_temperature_c:
                "technical_resource_temperature_c",
            technical_resource_temperature_c:
                "technical_resource_temperature_c",
            technical_possible_flow_l_s:
                "technical_possible_discharge_l_s",
            technical_possible_discharge_l_s:
                "technical_possible_discharge_l_s",
            operation_start_year:
                "operation_start_year"
        };

        function headlineDuplicate(key,value) {

            const target=headlineAliases[key];

            if (!target) return false;

            return headlineValues.has(target)
                && valueText(value)===
                    headlineValues.get(target);
        }

        function sameHeadline(key,value) {

            const canonical = aliases[key] || key;

            const depthAliases = [
                "depth_m","total_depth_m",
                "facility_depth_m",
                "documented_total_depth_m"
            ];

            const target = depthAliases.includes(key)
                ? "total_depth_m"
                : canonical;

            return headlineValues.has(target)
                && valueText(value) === headlineValues.get(target);
        }

        function cleanObject(obj,root=false) {

            if (Array.isArray(obj)) {

                return obj.map(value=>
                    cleanObject(value,false)
                );
            }

            if (!obj || typeof obj!=="object") {
                return obj;
            }

            const output={};

            for (const [key,value] of Object.entries(obj)) {

                if (collectSource(key,value,ctx)) continue;

                if (!allowedKey(key)) continue;

                if (root && identityFields.has(key)) {
                    continue;
                }

                // Preserve scientific scope and restrictions.
                if (Object.hasOwn(scientificNotes,key)) {

                    if (value===true) {
                        ctx.notes.add(scientificNotes[key]);
                    }

                    continue;
                }

                if (
                    key==="observed_discharge_is_not_approved_resource"
                    && value===true
                ) {

                    ctx.notes.add(
                        "Наблюдаваният дебит не е утвърден експлоатационен ресурс."
                    );

                    continue;
                }

                if (
                    key==="flow_values_additive"
                    && value===false
                ) {

                    ctx.notes.add(
                        "Посочените дебити не трябва да се сумират."
                    );

                    // Preserve row-level restriction.
                    output[key]=false;
                    continue;
                }

                if (
                    key==="exact_water_inflow_depths_documented"
                    && value===false
                ) {

                    ctx.notes.add(
                        "Точните дълбочини на водопритоците не са документирани."
                    );

                    continue;
                }

                const cleaned=cleanObject(value,false);

                if (
                    cleaned && typeof cleaned==="object"
                    && !Object.keys(cleaned).length
                ) continue;

                output[key]=cleaned;
            }

            return output;
        }

        function add(key,value,origin,root=true) {

            if (collectSource(key,value,ctx)) return;

            if (!allowedKey(key)) return;

            if (root && identityFields.has(key)) return;

            if (containers.has(key) &&
                value && typeof value==="object" &&
                !Array.isArray(value)) {

                for (const [field,item] of Object.entries(value)) {
                    add(field,item,origin,false);
                }

                return;
            }

            if (
                value===null ||
                value===undefined ||
                value===""
            ) return;

            // Headline values are removed only from
            // top-level fields, never interval observations.
            if (root && sameHeadline(key,value)) return;

            if (headlineDuplicate(key,value)) return;



            let input=value;

            if (
                value &&
                typeof value==="object" &&
                !Array.isArray(value) &&
                [
                    "groundwater_discharge",
                    "water_temperature",
                    "official_technical_parameters"
                ].includes(key)
            ) {

                input={...value};

                for (
                    const [field,item]
                    of Object.entries(input)
                ) {

                    if (headlineDuplicate(field,item)) {
                        delete input[field];
                    }
                }
            }

            const cleaned=cleanObject(input);


            if (
                cleaned && typeof cleaned==="object"
                && !Object.keys(cleaned).length
            ) return;

            const canonical=aliases[key] || key;
            const group=groupFor(canonical);
            const fingerprint=stable(cleaned);

            const signature=group+":"+canonical;

            if (!origins.has(signature)) {
                origins.set(signature,new Set());
            }

            const seen=origins.get(signature);

            if (seen.has(fingerprint)) return;

            seen.add(fingerprint);

            if (!Object.hasOwn(groups[group],canonical)) {

                groups[group][canonical]=[
                    {value:cleaned,origin}
                ];

            }else{

                groups[group][canonical].push({
                    value:cleaned,origin
                });
            }
        }

        for (const [key,value] of Object.entries(r)) {

            add(key,value,"Проучвателна документация");
        }

        for (const row of result.registry || []) {

            add(row.key,row.value,"Официален регистър");
        }

        for (const section of mineralSections) {

            for (
                const [key,value] of
                Object.entries(section.data || {})
            ) {

                add(
                    key,value,
                    section.title_bg ||
                        "Документални данни"
                );
            }
        }

        const extra=result.mineralTechnical?.labels || {};

        for (const row of result.registry || []) {
            if (!Object.hasOwn(extra,row.key)) {
                extra[row.key]=row.label;
            }
        }

        let output =
            '<div class="sondi-passport-description">'+
            esc(valueText(
                p.facility_type ||
                p.facility_kind ||
                r.borehole_type ||
                "Водовземно съоръжение"
            ));

        const operational=valueText(p.operational_status);

        if (operational) {
            output+=" · "+esc(operational);
        }

        output+='</div>';

        if (headline.length) {

            output += '<div class="sondi-passport-metrics">'+
                headline.join("")+'</div>';
        }

        const coordinates =
            feature?.geometry?.coordinates;

        const lat = coordinates?.[1] ??
            r.coordinates?.latitude ??
            p.coordinates?.latitude;

        const lon = coordinates?.[0] ??
            r.coordinates?.longitude ??
            p.coordinates?.longitude;

        if (
            lat!=null && lon!=null &&
            Number.isFinite(Number(lat)) &&
            Number.isFinite(Number(lon))
        ) {

            output += '<p class="sondi-passport-coordinates">'+
                'Координати: '+
                esc(Number(lat).toFixed(7))+
                ', '+esc(Number(lon).toFixed(7))+
                '</p>';
        }

        if (window.sondiBoreholeProfile) {

            output +=
                window.sondiBoreholeProfile.renderPassport(
                    result
                );
        }

        const renderedGroups={};

        for (
            const [group,fields]
            of Object.entries(groups)
        ) {

            let content="";

            for (
                const [key,items]
                of Object.entries(fields)
            ) {

                const label=labelFor(key,extra);

                if (!label) {

                    ctx.unknown.add(key);
                    continue;
                }

                const displayed=new Set();
                const blocks=[];

                for (const item of consolidate(items)) {

                    const body=render(
                        item.value,extra,ctx,key
                    );

                    if (!body || displayed.has(body)) {
                        continue;
                    }

                    displayed.add(body);

                    blocks.push({
                        body,
                        origin:item.origin
                    });
                }

                if (!blocks.length) continue;

                if (blocks.length===1) {

                    content+=
                        '<div class="sondi-passport-field">'+
                        '<b>'+esc(label)+'</b>'+
                        blocks[0].body+'</div>';

                }else{

                    // Distinct values remain separate.
                    content+=section(
                        label,
                        blocks.map(block=>
                            '<div class="sondi-passport-field">'+
                            '<small>'+esc(block.origin)+'</small>'+
                            block.body+'</div>'
                        ).join("")
                    );
                }
            }

            renderedGroups[group]=content;
        }

        // Preserve the existing official warnings.
        renderedGroups.official +=
            officialHtml(ctx)+linkedHtml(ctx);

        // Keep uncategorised useful fields visible
        // inside the hydrogeological category.
        renderedGroups.hydro +=
            renderedGroups.additional
                ? section(
                    "Допълнителни документални характеристики",
                    renderedGroups.additional
                  )
                : "";

        for (const group of [
            "geology",
            "construction",
            "hydro",
            "historical",
            "official"
        ]) {

            output+=section(
                groupNames[group],
                renderedGroups[group]
            );
        }

        if (result.researchLoadFailed ||
            result.mineralTechnicalLoadFailed) {

            output +=
                '<p>Част от документалната информация '+
                'временно не може да бъде заредена.</p>';
        }

        output+=footer(ctx);

        if (ctx.unknown.size) {

            console.debug(
                "[SONDI] Unmapped passport fields:",
                [...ctx.unknown]
            );
        }


        // SONDI_FINAL_PUBLIC_TEXT_NORMALIZATION

        const publicTranslations = {
            deep_borehole_exact: "",
            mineral_thermal: "Минерална термална вода",
            documented_structural_zone:
                "Документирана структурна зона",
            OFFICIAL_EXACT: "",
            USER_FIELD_EXACT: "",
            EXPLICIT_IDENTITY_LINK: "",
            REGISTRY_ONLY: ""
        };

        // Normalize visible text without modifying
        // HTML attributes, links or source records.

        output = output.replace(
            />([^<>]+)</g,
            (match, content) => {

                let normalized = content;

                for (
                    const [key,value]
                    of Object.entries(publicTranslations)
                ) {

                    normalized = normalized.replace(
                        new RegExp(
                            "\\b"+key+"\\b","gi"
                        ),
                        value
                    );
                }

                return ">"+normalized+"<";
            }
        );

        return output;
    }


    window.sondiPassportPresentation = Object.freeze({
        unifiedPassport,
        context,
        render,
        section,
        uniqueSection,
        compact,
        research,
        registry,
        footer,
        valueText,
        allowedKey,
        labelFor
    });

})();


/* SONDI_PASSPORT_UTF8_REPAIR_V2 */
/* SONDI_PASSPORT_UTF8_REPAIR_V1 */
/* SONDI_BOREHOLE_REGISTRY_V2 */

/* SONDI_BOREHOLE_PASSPORT_V1 */
(function () {
    "use strict";

    const state = {
        promise: null
    };

    const layerNames = {
        RESEARCH: "Проучвателни сондажи",
        MINERAL: "Минерални води",
        OFFICIAL: "Официални водовземни съоръжения",
        EAST_AEGEAN: "Източнобеломорски район",
        BLACK_SEA: "Черноморски район",
        WEST_AEGEAN: "Западнобеломорски район",
        DANUBE: "Дунавски район"
    };

    function identity(value) {
        return typeof value === "string"
            ? value.trim()
            : "";
    }

    async function fetchJson(url) {
        const response = await fetch(url, {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(
                "Passport data HTTP " + response.status
            );
        }

        return response.json();
    }

    function loadPassportData() {
        if (state.promise) {
            return state.promise;
        }

        state.promise = Promise.all([
            fetchJson(
                "/geology-map/data/research_boreholes.json"
            ),
            fetchJson(
                "/geology-map/data/borehole_passport_index.json"
            )
        ]).then(([research, index]) => {

            if (
                !Array.isArray(research.boreholes)
                || index.schema_version !== 1
                || !index.mineral_to_research
            ) {
                throw new Error(
                    "Invalid passport data"
                );
            }

            const byId = new Map();

            for (const record of research.boreholes) {
                const id = identity(record.borehole_id);

                if (!id || byId.has(id)) {
                    throw new Error(
                        "Invalid research identity"
                    );
                }

                byId.set(id, record);
            }

            const mineralLinks = new Map(
                Object.entries(index.mineral_to_research)
            );

            for (const [mid, bid] of mineralLinks) {
                if (!mid || !byId.has(bid)) {
                    throw new Error(
                        "Invalid passport index link"
                    );
                }
            }

            return { byId, mineralLinks };

        }).catch(error => {
            state.promise = null;
            throw error;
        });

        return state.promise;
    }

    async function resolveResearch(layer, properties) {
        const p = properties || {};

        if (
            layer !== "RESEARCH"
            && layer !== "MINERAL"
        ) {
            return null;
        }

        const data = await loadPassportData();

        let id = "";

        if (layer === "RESEARCH") {
            id = identity(p.borehole_id);
        }

        if (layer === "MINERAL") {
            id = data.mineralLinks.get(
                identity(p.mineral_id)
            ) || "";

            const explicitId = identity(
                p.national_borehole_id
            );

            if (explicitId && id && explicitId !== id) {
                return null;
            }
        }

        return id
            ? data.byId.get(id) || null
            : null;
    }

    const publicFields = {
        name: "Наименование",
        name_bg: "Наименование",
        facility: "Съоръжение",
        facility_name: "Наименование на съоръжението",
        facility_type: "Вид съоръжение",
        facility_kind: "Тип съоръжение",
        settlement: "Населено място",
        municipality: "Община",
        district: "Област",
        oblast: "Област",
        deposit: "Находище",
        basin_directorate: "Басейнова дирекция",
        registration_number: "Регистрационен номер",
        registry_number: "Регистров номер",
        facility_registration: "Регистрация на съоръжението",
        groundwater_body_code: "Подземно водно тяло",
        gwb_code: "Подземно водно тяло",
        aquifer: "Водоносен хоризонт",
        aquifer_name: "Водоносен хоризонт",
        depth_m: "Дълбочина (м)",
        total_depth_m: "Обща дълбочина (м)",
        facility_depth_m: "Дълбочина (м)",
        construction_year: "Година на изграждане",
        year: "Година",
        year_built: "Година на изграждане",
        temperature_c: "Температура (°C)",
        static_water_level_m: "Статично водно ниво (м)",
        dynamic_water_level_m: "Динамично водно ниво (м)",
        average_flow_l_s: "Среден дебит (л/сек)",
        maximum_flow_l_s: "Максимален дебит (л/сек)",
        technical_possible_discharge_l_s:
            "Технически възможен дебит (л/сек)",
        annual_volume_m3: "Годишно количество (м³)",
        permitted_volume_m3: "Разрешено количество (м³)",
        authorized_annual_volume_m3:
            "Разрешено годишно количество (м³)",
        water_use_purpose: "Предназначение",
        purpose: "Предназначение",
        status: "Статус",
        operational_status: "Експлоатационен статус",
        coordinate_status: "Статус на координатите",
        coordinate_accuracy: "Точност на координатите",
        source_date: "Дата на източника",
        reference_date: "Актуалност на данните",
        category: "Категория",
        display_category: "Вид на съоръжението",
        facility_status: "Състояние на съоръжението",
        locality: "Местност",
        terrain_elevation_m: "Кота на терена (м)",
        elevation_m: "Надморска височина (м)",
        coordinate_note: "Бележка за координатите",
        coordinate_method: "Метод на определяне на координатите",
        source_region: "Регион на източника",
        source_register: "Изходен регистър",
        source_row: "Ред в изходния регистър",
        source_sheet: "Таблица от изходния регистър",
        national_register_row: "Ред в националния регистър",
        annual_authorized_volume_m3: "Разрешено годишно количество (м³)",
        daily_authorized_volume_m3: "Разрешено дневно количество (м³)",
        daily_volume_m3: "Дневно количество (м³)",
        aquifer_thickness_m: "Мощност на водоносния хоризонт (м)",
        canonical_code: "Код на подземното водно тяло",
        hydraulic_conductivity_m_day: "Коефициент на филтрация (м/ден)",
        transmissivity_m2_day: "Трансмисивност (м²/ден)",
        max_discharge_lps: "Максимален дебит (л/сек)",
        mean_discharge_lps: "Среден дебит (л/сек)",
        mean_flow_l_s: "Среден дебит (л/сек)",
        mean_discharge_l_s: "Среден дебит (л/сек)",
        average_discharge_l_s: "Среден дебит (л/сек)",
        max_flow_l_s: "Максимален дебит (л/сек)",
        maximum_discharge_l_s: "Максимален дебит (л/сек)",
        technical_possible_flow_l_s: "Технически възможен дебит (л/сек)",
        permit_number: "Номер на разрешителното",
        permit_number_date: "Номер и дата на разрешителното",
        permit_date: "Дата на разрешителното",
        start_date: "Начална дата",
        end_date_resolved: "Краен срок на разрешителното",
        end_date_raw: "Краен срок според изходния регистър",
        status_note: "Бележка за статуса",
        facility_id: "Идентификатор на съоръжението",
        borehole_id: "Идентификатор на сондажа",
        national_borehole_id: "Национален идентификатор",
        mineral_id: "Идентификатор на минералното съоръжение",
        previous_mineral_id: "Предходен идентификатор",
        section: "Участък",
        source: "Документален източник",
        source_url: "Адрес на публичния документ",
        mapped_status: "Статус на картографирането",
        temperature_class: "Температурен клас",
        depth_status: "Статус на данните за дълбочината",
        static_level_m: "Статично водно ниво (м)",
        dynamic_level_m: "Динамично водно ниво (м)",
        water_horizon: "Водоносен хоризонт",
        aquifer_horizon: "Водоносен хоризонт",
        water_body_code: "Код на водното тяло",
        water_type: "Вид на водата",
        zone_type: "Тип на зоната",
        feature_type: "Вид на обекта",
        region_code: "Регионален код",
        source_reference: "Документална референция",
        latitude_raw: "Географска ширина според източника",
        longitude_raw: "Географска дължина според източника",
        coordinate_source_column: "Колона на координатите в регистъра",
        ownership_regime: "Режим на собственост на ресурса",
        ownership_match_level: "Степен на потвърждение на режима"
    };

    function registryDetails(properties) {
        const p = properties || {};

        return Object.entries(publicFields)
            .filter(([key]) => {
                const value = p[key];

                return (
                    value !== null
                    && value !== undefined
                    && value !== ""
                    && (
                        typeof value === "string"
                        || typeof value === "number"
                        || typeof value === "boolean"
                    )
                    && !(
                        typeof value === "string"
                        && /^(?:[A-Za-z]:[\\/]|file:\/\/)/i.test(value)
                    )
                );
            })
            .map(([key, label]) => ({
                key,
                label,
                value: p[key]
            }));
    }


    // SONDI_MINERAL_TECHNICAL_PASSPORT_V1

    let technicalCatalogPromise = null;

    function loadMineralTechnicalCatalog() {

        if (!technicalCatalogPromise) {

            technicalCatalogPromise = fetchJson(
                "/geology-map/data/mineral_technical_passports.json"
            ).then(catalog => {

                if (
                    catalog.schema_version !== 1 ||
                    !catalog.facilities ||
                    !catalog.labels
                ) {
                    throw new Error(
                        "Invalid technical catalog"
                    );
                }

                return catalog;

            }).catch(error => {

                technicalCatalogPromise = null;
                throw error;
            });
        }

        return technicalCatalogPromise;
    }

    async function resolveMineralTechnical(layer,p) {

        let mineralId = "";

        if (layer === "MINERAL") {

            mineralId = identity(p.mineral_id);

        } else if (layer === "RESEARCH") {

            const bid = identity(p.borehole_id);

            const data = await loadPassportData();

            const matchingIds = [];

            for (
                const [mid,researchId]
                of data.mineralLinks
            ) {
                if (researchId === bid) {
                    matchingIds.push(mid);
                }
            }

            if (matchingIds.length === 1) {
                mineralId = matchingIds[0];
            }
        }

        if (!mineralId) return null;

        const catalog =
            await loadMineralTechnicalCatalog();

        if (!Object.prototype.hasOwnProperty.call(
            catalog.facilities,mineralId
        )) return null;

        return {
            mineralId,
            labels:catalog.labels,
            sections:
                catalog.facilities[mineralId].sections
        };
    }


    // SONDI_OFFICIAL_IDENTITY_BRIDGE_V1

    const confirmedOfficialMineralIds =
        new Set([]);

    function passportIdentityLayer(layer, properties) {

        if (
            layer === "OFFICIAL" &&
            confirmedOfficialMineralIds.has(
                String(properties?.mineral_id || "").trim()
            )
        ) {
            return "MINERAL";
        }

        return layer;
    }


    async function resolveBasePassport(layer, feature) {
        if (
            !Object.prototype.hasOwnProperty.call(
                layerNames, layer
            )
        ) {
            throw new Error("Unknown passport layer");
        }

        const p = feature?.properties || {};

        const registry = registryDetails(p);

        let research = null;
        let researchLoadFailed = false;

        try {
            research = await resolveResearch(passportIdentityLayer(layer,p),p);
        } catch (error) {
            researchLoadFailed = true;
            console.error(
                "[SONDI] Passport research load failed",
                error
            );
        }


        let mineralTechnical = null;
        let mineralTechnicalLoadFailed = false;

        try {
            mineralTechnical =
                await resolveMineralTechnical(passportIdentityLayer(layer,p),p);
        } catch (error) {
            mineralTechnicalLoadFailed = true;
            console.error(
                "[SONDI] Technical catalog load failed",
                error
            );
        }

        return {
            layer,
            layerName: layerNames[layer],
            registry,
            research,
            researchLoadFailed,
            mineralTechnical,
            mineralTechnicalLoadFailed,

            identityStatus: research
                ? "EXPLICIT_IDENTITY_LINK"
                : "REGISTRY_ONLY"
        };
    }


    // SONDI_DOCUMENTARY_REGISTER_BRIDGE_V2

    const documentaryRegisterLinks = [{"feature_index": 4, "registry_number": "451070003/12.01.2007", "borehole_id": "PLD-Z061", "coordinates": [23.1138719, 41.8932361], "depth_m": 750.2, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 6, "registry_number": "451070001/12.01.2007", "borehole_id": "PLD-Z065", "coordinates": [23.1091714, 41.8903536], "depth_m": 422.2, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 8, "registry_number": "451070007/12.01.2007", "borehole_id": "PLD-Z066", "coordinates": [23.1089617, 41.889845], "depth_m": 452.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 39, "registry_number": "351018004  26.03.2008г.", "borehole_id": "PLD-Z113", "coordinates": [23.9731389, 41.9952222], "depth_m": 53.3, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 104, "registry_number": "РМН1 - 014001", "borehole_id": "MON-BER-BARZIA-1", "coordinates": [23.1595167, 43.1898333], "depth_m": 425.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 105, "registry_number": "РМН1 - 014001", "borehole_id": "MON-BER-BARZIA-1", "coordinates": [23.1595167, 43.1898333], "depth_m": 425.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 106, "registry_number": "РМН1 - 014001", "borehole_id": "MON-BER-BARZIA-1", "coordinates": [23.1595167, 43.1898333], "depth_m": 425.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 107, "registry_number": "РМН1 - 014001", "borehole_id": "MON-BER-BARZIA-1", "coordinates": [23.1595167, 43.1898333], "depth_m": 425.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 147, "registry_number": "РМН1 - 031010", "borehole_id": "SOF-RP-S44HG", "coordinates": [23.5220861, 42.6710278], "depth_m": 690.3, "evidence_paths": ["coordinates.registry_number"]}, {"feature_index": 148, "registry_number": "РМН1 - 031011", "borehole_id": "SOF-RP-S45HG", "coordinates": [23.5211605, 42.6655056], "depth_m": 679.8, "evidence_paths": ["coordinates.registry_number"]}, {"feature_index": 149, "registry_number": "РМН1 - 031012", "borehole_id": "SOF-RP-S46HG", "coordinates": [23.5221481, 42.6678286], "depth_m": 652.0, "evidence_paths": ["coordinates.registry_number"]}, {"feature_index": 151, "registry_number": "РМН1 - 031014", "borehole_id": "SOF-RP-S50HG", "coordinates": [23.5183453, 42.6699056], "depth_m": 679.2, "evidence_paths": ["coordinates.registry_number"]}, {"feature_index": 152, "registry_number": "РМН1 - 031015", "borehole_id": "SOF-RP-S53HG", "coordinates": [23.5152436, 42.6687746], "depth_m": 571.2, "evidence_paths": ["coordinates.registry_number"]}, {"feature_index": 176, "registry_number": "РМН1 - 071001", "borehole_id": "MON-BER-SLATINA-3HG", "coordinates": [23.224, 43.2146111], "depth_m": 613.1, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 179, "registry_number": "РМН1 - 075001", "borehole_id": "SOF-CITY-GORNA-BANYA-C3", "coordinates": [23.2390278, 42.6790833], "depth_m": 425.6, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 219, "registry_number": "РМН1 - 083002", "borehole_id": "SOF-CITY-CENTER-C3HG", "coordinates": [23.3250389, 42.6979833], "depth_m": 490.7, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 273, "registry_number": "251 100 00007/ 26.03.2008 г", "borehole_id": "VARNA-S3-VN-A1-050-01", "coordinates": [28.014145, 43.2294944], "depth_m": 1842.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 274, "registry_number": "251 100 00008/ 26.03.2008 г", "borehole_id": "VARNA-S3-VN-A1-006-01", "coordinates": [27.8967822, 43.1908847], "depth_m": 2106.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 282, "registry_number": "251 100 00016/ 26.03.2008 г", "borehole_id": "VARNA-S3-VN-A1-030-01", "coordinates": [28.0324117, 43.2600025], "depth_m": 1774.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 284, "registry_number": "251 100 00018/ 26.03.2008 г", "borehole_id": "VARNA-S3-VN-A1-010-01", "coordinates": [27.9230581, 43.2011489], "depth_m": 1992.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 285, "registry_number": "251 101 00019/  27.03.2008 г", "borehole_id": "VARNA-S3-VN-A1-027-01", "coordinates": [27.8842689, 43.1844072], "depth_m": 520.8, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 286, "registry_number": "251 101 00020/        27.03.2008 г", "borehole_id": "VARNA-S3-VN-A1-031-01", "coordinates": [27.8401097, 43.2088939], "depth_m": 578.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 293, "registry_number": "251 100 00030/ 27.03.2008 г", "borehole_id": "VARNA-S3-VN-A1-029-01", "coordinates": [28.0264467, 43.2465636], "depth_m": 1800.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 299, "registry_number": "251 100 00036/    27.03.2008 г", "borehole_id": "VARNA-S3-VN-A1-007-01", "coordinates": [27.9068831, 43.2004544], "depth_m": 1802.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 324, "registry_number": "251 101 00065/        31.03.2008 г", "borehole_id": "VARNA-S3-VN-A1-028-01", "coordinates": [28.0109461, 43.2255272], "depth_m": 817.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 346, "registry_number": "251100 00099/ 15.04.2008г.", "borehole_id": "DOB-BH-024", "coordinates": [28.2429353, 43.4059186], "depth_m": 860.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 347, "registry_number": "251 100 00100/ 09.04.2008 г", "borehole_id": "DOB-BH-002", "coordinates": [28.2508683, 43.4070928], "depth_m": 1100.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 348, "registry_number": "251100 00101                  /15.04.2008 г", "borehole_id": "DOB-BH-004", "coordinates": [28.0639777, 43.3417969], "depth_m": 1400.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 353, "registry_number": "251 100 00107 15.04.2008г.", "borehole_id": "DOB-BH-058", "coordinates": [28.0856257, 43.3718062], "depth_m": 1500.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 354, "registry_number": "251 100 00108/ 15.04.2008г.", "borehole_id": "DOB-BH-059", "coordinates": [28.0618228, 43.3708756], "depth_m": 1681.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 355, "registry_number": "251 100 00109/ 15.04.2008г.", "borehole_id": "DOB-BH-032", "coordinates": [28.0781246, 43.3648218], "depth_m": 1409.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 356, "registry_number": "251 100 00110/ 15.04.2008г.", "borehole_id": "DOB-BH-014", "coordinates": [28.1983456, 43.4156086], "depth_m": 1228.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 357, "registry_number": "251 100 00111/ 15.04.2008г.", "borehole_id": "DOB-BH-034", "coordinates": [28.2263656, 43.4139522], "depth_m": 1102.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 360, "registry_number": "251 088 00114/ 07.05.2008г.", "borehole_id": "BG-SADIEVO-B20", "coordinates": [27.3133333, 42.6742222], "depth_m": 185.4, "evidence_paths": ["coordinates.original_coordinate_metadata.coordinate_provenance.registry_number"]}, {"feature_index": 361, "registry_number": "251 088 00115/ 07.05.2008г.", "borehole_id": "BG-SADIEVO-B88", "coordinates": [27.3127778, 42.6734722], "depth_m": 520.6, "evidence_paths": ["coordinates.original_coordinate_metadata.coordinate_provenance.registry_number"]}, {"feature_index": 362, "registry_number": "251 032 00116/ 07.05.2008г.", "borehole_id": "BG-KAMENAR-B53", "coordinates": [27.5723333, 42.6236389], "depth_m": 247.8, "evidence_paths": ["coordinates.original_coordinate_metadata.coordinate_provenance.registry_number"]}, {"feature_index": 368, "registry_number": "251 063 00123/ 07.05.2008г.", "borehole_id": "BG-RUDNIK-B166", "coordinates": [27.4802222, 42.6056111], "depth_m": 201.4, "evidence_paths": ["coordinates.original_coordinate_metadata.coordinate_provenance.registry_number"]}, {"feature_index": 369, "registry_number": "251 030 00124/ 07.05.2008г.", "borehole_id": "BG-IZVORISHTE-B81", "coordinates": [27.4120278, 42.6185278], "depth_m": 150.5, "evidence_paths": ["coordinates.original_coordinate_metadata.coordinate_provenance.registry_number"]}, {"feature_index": 372, "registry_number": "251 013 00127/ 08.05.2008г.", "borehole_id": "BG-BURGASKI-BANI-B191", "coordinates": [27.3938889, 42.6117778], "depth_m": 133.5, "evidence_paths": ["coordinates.original_coordinate_metadata.coordinate_provenance.registry_number"]}, {"feature_index": 378, "registry_number": "251 100 00133/28.05.2014", "borehole_id": "DOB-BH-042", "coordinates": [28.2371692, 43.4086775], "depth_m": 1000.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 383, "registry_number": "нов - 215 026 00139/11.09.2015г./стар -252 026 00817/ 12.07.2007/", "borehole_id": "DOB-BH-035", "coordinates": [28.0595833, 43.3518333], "depth_m": 700.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}, {"feature_index": 401, "registry_number": "нов - 251 100 00157/16.06.2020 /стар - 252 041 00883/ 15.07.2007/", "borehole_id": "DOB-BH-030", "coordinates": [28.2787586, 43.4413558], "depth_m": 1180.0, "evidence_paths": ["coordinates.coordinate_provenance.registry_properties.registry_number", "coordinates.coordinate_provenance.sources[0].registry_number", "coordinates.registry_number"]}];

    function documentaryRegisterMatch(feature) {

        const p = feature?.properties || {};

        const registry = String(
            p.registry_number || ""
        ).trim();

        const coordinates = feature?.geometry?.coordinates;

        if (
            feature?.geometry?.type !== "Point" ||
            !Array.isArray(coordinates) ||
            coordinates.length < 2
        ) return null;

        const lon = Number(coordinates[0]);
        const lat = Number(coordinates[1]);

        if (!Number.isFinite(lon) ||
            !Number.isFinite(lat)) return null;

        const rawDepth =
            p.total_depth_m ??
            p.depth_m ??
            p.facility_depth_m;

        if (
            rawDepth === null ||
            rawDepth === undefined ||
            rawDepth === "" ||
            typeof rawDepth === "boolean"
        ) return null;

        const depth = Number(
            String(rawDepth).replace(",",".")
        );

        if (!Number.isFinite(depth)) return null;

        const matches = documentaryRegisterLinks.filter(
            row =>
                row.registry_number === registry &&
                Math.abs(row.coordinates[0]-lon)<0.000001 &&
                Math.abs(row.coordinates[1]-lat)<0.000001 &&
                Math.abs(row.depth_m-depth)<=1
        );

        const ids = new Set(
            matches.map(row => row.borehole_id)
        );

        return ids.size === 1
            ? matches[0]
            : null;
    }

    async function resolveDocumentaryPassport(layer,feature) {

        const result = await resolveBasePassport(
            layer,feature
        );

        if (layer !== "OFFICIAL") return result;

        const match = documentaryRegisterMatch(feature);

        if (!match) return result;

        const linked = await resolveBasePassport(
            "RESEARCH",
            {
                properties:{
                    borehole_id:match.borehole_id
                }
            }
        );

        if (!linked.research) {

            return {
                ...result,
                researchLoadFailed:
                    linked.researchLoadFailed
            };
        }

        return {
            ...result,
            research:linked.research,
            mineralTechnical:
                linked.mineralTechnical ||
                result.mineralTechnical,
            mineralTechnicalLoadFailed:
                linked.mineralTechnicalLoadFailed,
            identityStatus:"EXPLICIT_IDENTITY_LINK"
        };
    }



    // SONDI_UNIFIED_REGISTER_ACCESS_V3

    const unifiedRegisterRows = [{"layer": "OFFICIAL", "feature_index": 4, "borehole_id": "PLD-Z061", "identities": [{"field": "registry_number", "value": "451070003/12.01.2007"}], "coordinates": [23.1138719, 41.8932361], "depth_m": 750.2}, {"layer": "OFFICIAL", "feature_index": 6, "borehole_id": "PLD-Z065", "identities": [{"field": "registry_number", "value": "451070001/12.01.2007"}], "coordinates": [23.1091714, 41.8903536], "depth_m": 422.2}, {"layer": "OFFICIAL", "feature_index": 8, "borehole_id": "PLD-Z066", "identities": [{"field": "registry_number", "value": "451070007/12.01.2007"}], "coordinates": [23.1089617, 41.889845], "depth_m": 452.0}, {"layer": "OFFICIAL", "feature_index": 39, "borehole_id": "PLD-Z113", "identities": [{"field": "registry_number", "value": "351018004  26.03.2008г."}], "coordinates": [23.9731389, 41.9952222], "depth_m": 53.3}, {"layer": "OFFICIAL", "feature_index": 104, "borehole_id": "MON-BER-BARZIA-1", "identities": [{"field": "registry_number", "value": "РМН1 - 014001"}], "coordinates": [23.1595167, 43.1898333], "depth_m": 425.0}, {"layer": "OFFICIAL", "feature_index": 105, "borehole_id": "MON-BER-BARZIA-1", "identities": [{"field": "registry_number", "value": "РМН1 - 014001"}], "coordinates": [23.1595167, 43.1898333], "depth_m": 425.0}, {"layer": "OFFICIAL", "feature_index": 106, "borehole_id": "MON-BER-BARZIA-1", "identities": [{"field": "registry_number", "value": "РМН1 - 014001"}], "coordinates": [23.1595167, 43.1898333], "depth_m": 425.0}, {"layer": "OFFICIAL", "feature_index": 107, "borehole_id": "MON-BER-BARZIA-1", "identities": [{"field": "registry_number", "value": "РМН1 - 014001"}], "coordinates": [23.1595167, 43.1898333], "depth_m": 425.0}, {"layer": "OFFICIAL", "feature_index": 147, "borehole_id": "SOF-RP-S44HG", "identities": [{"field": "registry_number", "value": "РМН1 - 031010"}], "coordinates": [23.5220861, 42.6710278], "depth_m": 690.3}, {"layer": "OFFICIAL", "feature_index": 148, "borehole_id": "SOF-RP-S45HG", "identities": [{"field": "registry_number", "value": "РМН1 - 031011"}], "coordinates": [23.5211605, 42.6655056], "depth_m": 679.8}, {"layer": "OFFICIAL", "feature_index": 149, "borehole_id": "SOF-RP-S46HG", "identities": [{"field": "registry_number", "value": "РМН1 - 031012"}], "coordinates": [23.5221481, 42.6678286], "depth_m": 652.0}, {"layer": "OFFICIAL", "feature_index": 151, "borehole_id": "SOF-RP-S50HG", "identities": [{"field": "registry_number", "value": "РМН1 - 031014"}], "coordinates": [23.5183453, 42.6699056], "depth_m": 679.2}, {"layer": "OFFICIAL", "feature_index": 152, "borehole_id": "SOF-RP-S53HG", "identities": [{"field": "registry_number", "value": "РМН1 - 031015"}], "coordinates": [23.5152436, 42.6687746], "depth_m": 571.2}, {"layer": "OFFICIAL", "feature_index": 176, "borehole_id": "MON-BER-SLATINA-3HG", "identities": [{"field": "registry_number", "value": "РМН1 - 071001"}], "coordinates": [23.224, 43.2146111], "depth_m": 613.1}, {"layer": "OFFICIAL", "feature_index": 179, "borehole_id": "SOF-CITY-GORNA-BANYA-C3", "identities": [{"field": "registry_number", "value": "РМН1 - 075001"}], "coordinates": [23.2390278, 42.6790833], "depth_m": 425.6}, {"layer": "OFFICIAL", "feature_index": 219, "borehole_id": "SOF-CITY-CENTER-C3HG", "identities": [{"field": "registry_number", "value": "РМН1 - 083002"}], "coordinates": [23.3250389, 42.6979833], "depth_m": 490.7}, {"layer": "OFFICIAL", "feature_index": 273, "borehole_id": "VARNA-S3-VN-A1-050-01", "identities": [{"field": "registry_number", "value": "251 100 00007/ 26.03.2008 г"}], "coordinates": [28.014145, 43.2294944], "depth_m": 1842.0}, {"layer": "OFFICIAL", "feature_index": 274, "borehole_id": "VARNA-S3-VN-A1-006-01", "identities": [{"field": "registry_number", "value": "251 100 00008/ 26.03.2008 г"}], "coordinates": [27.8967822, 43.1908847], "depth_m": 2106.0}, {"layer": "OFFICIAL", "feature_index": 282, "borehole_id": "VARNA-S3-VN-A1-030-01", "identities": [{"field": "registry_number", "value": "251 100 00016/ 26.03.2008 г"}], "coordinates": [28.0324117, 43.2600025], "depth_m": 1774.0}, {"layer": "OFFICIAL", "feature_index": 284, "borehole_id": "VARNA-S3-VN-A1-010-01", "identities": [{"field": "registry_number", "value": "251 100 00018/ 26.03.2008 г"}], "coordinates": [27.9230581, 43.2011489], "depth_m": 1992.0}, {"layer": "OFFICIAL", "feature_index": 285, "borehole_id": "VARNA-S3-VN-A1-027-01", "identities": [{"field": "registry_number", "value": "251 101 00019/  27.03.2008 г"}], "coordinates": [27.8842689, 43.1844072], "depth_m": 520.8}, {"layer": "OFFICIAL", "feature_index": 286, "borehole_id": "VARNA-S3-VN-A1-031-01", "identities": [{"field": "registry_number", "value": "251 101 00020/        27.03.2008 г"}], "coordinates": [27.8401097, 43.2088939], "depth_m": 578.0}, {"layer": "OFFICIAL", "feature_index": 293, "borehole_id": "VARNA-S3-VN-A1-029-01", "identities": [{"field": "registry_number", "value": "251 100 00030/ 27.03.2008 г"}], "coordinates": [28.0264467, 43.2465636], "depth_m": 1800.0}, {"layer": "OFFICIAL", "feature_index": 299, "borehole_id": "VARNA-S3-VN-A1-007-01", "identities": [{"field": "registry_number", "value": "251 100 00036/    27.03.2008 г"}], "coordinates": [27.9068831, 43.2004544], "depth_m": 1802.0}, {"layer": "OFFICIAL", "feature_index": 324, "borehole_id": "VARNA-S3-VN-A1-028-01", "identities": [{"field": "registry_number", "value": "251 101 00065/        31.03.2008 г"}], "coordinates": [28.0109461, 43.2255272], "depth_m": 817.0}, {"layer": "OFFICIAL", "feature_index": 346, "borehole_id": "DOB-BH-024", "identities": [{"field": "registry_number", "value": "251100 00099/ 15.04.2008г."}], "coordinates": [28.2429353, 43.4059186], "depth_m": 860.0}, {"layer": "OFFICIAL", "feature_index": 347, "borehole_id": "DOB-BH-002", "identities": [{"field": "registry_number", "value": "251 100 00100/ 09.04.2008 г"}], "coordinates": [28.2508683, 43.4070928], "depth_m": 1100.0}, {"layer": "OFFICIAL", "feature_index": 348, "borehole_id": "DOB-BH-004", "identities": [{"field": "registry_number", "value": "251100 00101                  /15.04.2008 г"}], "coordinates": [28.0639777, 43.3417969], "depth_m": 1400.0}, {"layer": "OFFICIAL", "feature_index": 353, "borehole_id": "DOB-BH-058", "identities": [{"field": "registry_number", "value": "251 100 00107 15.04.2008г."}], "coordinates": [28.0856257, 43.3718062], "depth_m": 1500.0}, {"layer": "OFFICIAL", "feature_index": 354, "borehole_id": "DOB-BH-059", "identities": [{"field": "registry_number", "value": "251 100 00108/ 15.04.2008г."}], "coordinates": [28.0618228, 43.3708756], "depth_m": 1681.0}, {"layer": "OFFICIAL", "feature_index": 355, "borehole_id": "DOB-BH-032", "identities": [{"field": "registry_number", "value": "251 100 00109/ 15.04.2008г."}], "coordinates": [28.0781246, 43.3648218], "depth_m": 1409.0}, {"layer": "OFFICIAL", "feature_index": 356, "borehole_id": "DOB-BH-014", "identities": [{"field": "registry_number", "value": "251 100 00110/ 15.04.2008г."}], "coordinates": [28.1983456, 43.4156086], "depth_m": 1228.0}, {"layer": "OFFICIAL", "feature_index": 357, "borehole_id": "DOB-BH-034", "identities": [{"field": "registry_number", "value": "251 100 00111/ 15.04.2008г."}], "coordinates": [28.2263656, 43.4139522], "depth_m": 1102.0}, {"layer": "OFFICIAL", "feature_index": 360, "borehole_id": "BG-SADIEVO-B20", "identities": [{"field": "registry_number", "value": "251 088 00114/ 07.05.2008г."}], "coordinates": [27.3133333, 42.6742222], "depth_m": 185.4}, {"layer": "OFFICIAL", "feature_index": 361, "borehole_id": "BG-SADIEVO-B88", "identities": [{"field": "registry_number", "value": "251 088 00115/ 07.05.2008г."}], "coordinates": [27.3127778, 42.6734722], "depth_m": 520.6}, {"layer": "OFFICIAL", "feature_index": 362, "borehole_id": "BG-KAMENAR-B53", "identities": [{"field": "registry_number", "value": "251 032 00116/ 07.05.2008г."}], "coordinates": [27.5723333, 42.6236389], "depth_m": 247.8}, {"layer": "OFFICIAL", "feature_index": 368, "borehole_id": "BG-RUDNIK-B166", "identities": [{"field": "registry_number", "value": " 251 063 00123/ 07.05.2008г."}], "coordinates": [27.4802222, 42.6056111], "depth_m": 201.4}, {"layer": "OFFICIAL", "feature_index": 369, "borehole_id": "BG-IZVORISHTE-B81", "identities": [{"field": "registry_number", "value": " 251 030 00124/ 07.05.2008г."}], "coordinates": [27.4120278, 42.6185278], "depth_m": 150.5}, {"layer": "OFFICIAL", "feature_index": 372, "borehole_id": "BG-BURGASKI-BANI-B191", "identities": [{"field": "registry_number", "value": "251 013 00127/ 08.05.2008г."}], "coordinates": [27.3938889, 42.6117778], "depth_m": 133.5}, {"layer": "OFFICIAL", "feature_index": 378, "borehole_id": "DOB-BH-042", "identities": [{"field": "registry_number", "value": "251 100 00133/28.05.2014"}], "coordinates": [28.2371692, 43.4086775], "depth_m": 1000.0}, {"layer": "OFFICIAL", "feature_index": 383, "borehole_id": "DOB-BH-035", "identities": [{"field": "registry_number", "value": "нов - 215 026 00139/11.09.2015г./стар -252 026 00817/ 12.07.2007/"}], "coordinates": [28.0595833, 43.3518333], "depth_m": 700.0}, {"layer": "OFFICIAL", "feature_index": 401, "borehole_id": "DOB-BH-030", "identities": [{"field": "registry_number", "value": "нов - 251 100 00157/16.06.2020 /стар - 252 041 00883/ 15.07.2007/"}], "coordinates": [28.2787586, 43.4413558], "depth_m": 1180.0}];
    const unifiedRegisterDatasets = {"EAST_AEGEAN": "data/bd_ibr_ordinary_groundwater_wells.geojson", "BLACK_SEA": "data/bd_bs_ordinary_groundwater_wells.geojson", "WEST_AEGEAN": "public-data/bd_wabd_active_groundwater_facilities.geojson", "DANUBE": "public-data/bd_danube_active_groundwater_facilities.geojson", "OFFICIAL": "public-data/official_water_facilities.geojson"};

    const unifiedRegisterCache = new Map();

    function unifiedRegisterMatches(row,feature) {

        const p = feature?.properties || {};
        const coordinates = feature?.geometry?.coordinates;

        if (
            feature?.geometry?.type !== "Point" ||
            !Array.isArray(coordinates) ||
            coordinates.length < 2
        ) return false;

        if (!row.identities.every(item =>
            String(p[item.field] ?? "").trim() ===
            String(item.value ?? "").trim()
        )) return false;

        const lon = Number(coordinates[0]);
        const lat = Number(coordinates[1]);

        if (!Number.isFinite(lon) ||
            !Number.isFinite(lat)) return false;

        if (
            Math.abs(lon-row.coordinates[0])>0.000001 ||
            Math.abs(lat-row.coordinates[1])>0.000001
        ) return false;

        let depth = null;

        for (const key of [
            "total_depth_m",
            "depth_m",
            "facility_depth_m",
            "documented_total_depth_m"
        ]) {

            const value = p[key];

            if (
                value === null ||
                value === undefined ||
                value === "" ||
                typeof value === "boolean"
            ) continue;

            const n = Number(
                String(value).replace(",",".")
            );

            if (Number.isFinite(n) && n>0) {
                depth = n;
                break;
            }
        }

        return depth !== null &&
            Math.abs(depth-row.depth_m)<=1;
    }

    function unifiedRegisterDataset(layer) {

        if (!unifiedRegisterCache.has(layer)) {

            const filename =
                unifiedRegisterDatasets[layer];

            if (!filename) return Promise.resolve([]);

            const request = fetchJson(
                "/geology-map/" + filename
            ).then(data => {

                if (!Array.isArray(data.features)) {
                    throw new Error(
                        "Invalid register dataset"
                    );
                }

                return data.features;

            }).catch(error => {

                unifiedRegisterCache.delete(layer);
                throw error;
            });

            unifiedRegisterCache.set(layer,request);
        }

        return unifiedRegisterCache.get(layer);
    }

    function unifiedPublicRegisterFeature(feature) {

        const p = feature?.properties || {};

        // Return only fields already permitted
        // by the passport registry renderer.

        const properties = {};

        for (const key of Object.keys(publicFields)) {

            if (
                p[key] !== undefined &&
                p[key] !== null
            ) properties[key] = p[key];
        }

        const nestedFields = {
            bddr_facility_register: [
                "verified","matched_rows","source_date"
            ],
            bddr_permit_match: [
                "candidate_permit_numbers","match_quality"
            ],
            bddr_permit_reference: [
                "source_row","start_date_raw",
                "issue_date_raw","end_date_raw",
                "match_quality","source_date","permit_number"
            ],
            mineral_resource_register: [
                "allowable_drawdown_raw",
                "technical_possible_flow_l_s",
                "source_row","source_date","temperature_c",
                "pressure_level_raw","approved_resource_l_s",
                "dynamic_level_raw","static_level_raw",
                "ownership_regime"
            ]
        };

        for (const [section,fields] of Object.entries(
            nestedFields
        )) {

            const source = p[section];

            if (
                !source ||
                typeof source !== "object" ||
                Array.isArray(source)
            ) continue;

            const output = {};

            for (const field of fields) {

                if (
                    source[field] !== undefined &&
                    source[field] !== null
                ) output[field] = source[field];
            }

            properties[section] = output;
        }

        return {
            type:"Feature",
            geometry:feature.geometry,
            properties
        };
    }

    async function resolve(layer,feature) {

        let result = await resolveDocumentaryPassport(
            layer,feature
        );

        if (!result.research) {

            const matched = unifiedRegisterRows.filter(
                row =>
                    row.layer === layer &&
                    unifiedRegisterMatches(row,feature)
            );

            const ids = new Set(
                matched.map(row => row.borehole_id)
            );

            if (ids.size === 1) {

                const bid = matched[0].borehole_id;

                const linked = await resolveBasePassport(
                    "RESEARCH",
                    {properties:{borehole_id:bid}}
                );

                if (linked.research) {

                    result = {
                        ...result,
                        research:linked.research,
                        mineralTechnical:
                            linked.mineralTechnical ||
                            result.mineralTechnical,
                        mineralTechnicalLoadFailed:
                            linked.mineralTechnicalLoadFailed,
                        identityStatus:"EXPLICIT_IDENTITY_LINK"
                    };
                }
            }
        }

        const linkedRegisters = [];
        let linkedRegistersLoadFailed = false;

        if (result.research?.borehole_id) {

            const bid = result.research.borehole_id;

            const rows = unifiedRegisterRows.filter(
                row => row.borehole_id === bid
            );

            const seen = new Set();

            for (const row of rows) {

                try {

                    const features =
                        await unifiedRegisterDataset(
                            row.layer
                        );

                    const candidate =
                        features[row.feature_index];

                    if (!unifiedRegisterMatches(
                        row,candidate
                    )) continue;

                    const signature =
                        row.layer + ":" + row.feature_index;

                    if (seen.has(signature)) continue;

                    seen.add(signature);

                    if (
                        row.layer === layer &&
                        unifiedRegisterMatches(row,feature)
                    ) continue;

                    linkedRegisters.push({
                        layer:row.layer,
                        layerName:layerNames[row.layer],
                        feature:
                            unifiedPublicRegisterFeature(
                                candidate
                            )
                    });

                } catch (error) {

                    linkedRegistersLoadFailed = true;

                    console.warn(
                        "[SONDI] Linked register load failed",
                        error
                    );
                }
            }
        }

        return {
            ...result,
            linkedRegisters,
            linkedRegistersLoadFailed
        };
    }


    window.sondiBoreholePassport = Object.freeze({
        resolve,
        registryDetails
    });

})();


/* SONDI_BOREHOLE_PASSPORT_UI_V1 */

(function () {
    "use strict";

    const entries = new Map();

    let serial = 0;
    let activeRequest = 0;
    let previousFocus = null;

    function escapeHtml(value) {
        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function valueText(value) {
        if (value === true) return "Да";
        if (value === false) return "Не";

        if (typeof value === "number") {
            return value.toLocaleString("bg-BG", {
                maximumFractionDigits: 10
            });
        }

        return String(value ?? "");
    }

    function button(layer, feature) {
        const id = "sondi-passport-" + (++serial);

        entries.set(id, {
            layer,
            feature
        });

        return '<button type="button" ' +
            'class="sondi-passport-button" ' +
            'data-sondi-passport="' + id + '">' +
            'Подробна информация за съоръжението' +
            '</button>';
    }

    function close() {
        activeRequest++;

        const dialog = document.getElementById(
            "sondi-passport-dialog"
        );

        if (dialog && dialog.open) {
            dialog.close();
        }

        if (
            previousFocus &&
            previousFocus.isConnected
        ) {
            previousFocus.focus();
        }
    }

    function ensureDialog() {
        let dialog = document.getElementById(
            "sondi-passport-dialog"
        );

        if (dialog) return dialog;

        dialog = document.createElement("dialog");

        dialog.id = "sondi-passport-dialog";

        dialog.setAttribute(
            "aria-labelledby",
            "sondi-passport-title"
        );

        dialog.innerHTML = `
            <div class="sondi-passport-header">
                <div>
                    <h2 id="sondi-passport-title">
                        Подробна информация
                    </h2>
                    <div id="sondi-passport-subtitle"></div>
                </div>

                <button type="button"
                    class="sondi-passport-close"
                    aria-label="Затвори">
                    &#215;
                </button>
            </div>

            <div id="sondi-passport-body"
                aria-live="polite">
            </div>
        `;

        dialog.querySelector(
            ".sondi-passport-close"
        ).addEventListener("click", close);

        dialog.addEventListener("cancel", event => {
            event.preventDefault();
            close();
        });

        dialog.addEventListener("click", event => {
            if (event.target === dialog) close();
        });

        document.body.appendChild(dialog);

        return dialog;
    }


    let presentationContext = null;

    function registryHtml(rows) {

        return window.sondiPassportPresentation.registry(
            rows,presentationContext
        );
    }

    function technicalDataHtml(value,labels,key="") {

        return window.sondiPassportPresentation.render(
            value,
            labels || {},
            presentationContext,
            key
        );
    }


    function mineralTechnicalHtml(technical) {

        if (!technical?.sections?.length) return "";

        const ui = window.sondiPassportPresentation;

        let html = "";

        for (const section of technical.sections) {

            const content = ui.render(
                section.data,
                technical.labels || {},
                presentationContext
            );

            html += ui.uniqueSection(
                section.title_bg ||
                    "Минерални характеристики",
                content,
                presentationContext
            );
        }

        if (!html) return "";

        return '<section class="sondi-passport-section">'+
            '<h3>Минерални и допълнителни технически данни</h3>'+
            html+'</section>';
    }

// SONDI_OFFICIAL_REGISTER_DETAILS_V1

    const officialRegisterLabels = {"verified": "Проверен регистров запис", "matched_rows": "Съответстващи редове в регистъра", "source_date": "Дата на източника", "source_row": "Ред в източника", "match_quality": "Качество на съответствието", "candidate_permit_numbers": "Възможни разрешителни", "permit_number": "Номер на разрешителното", "start_date_raw": "Начална дата според регистъра", "issue_date_raw": "Дата на издаване според регистъра", "end_date_raw": "Крайна дата според регистъра", "allowable_drawdown_raw": "Допустимо понижение според регистъра", "technical_possible_flow_l_s": "Технически възможен дебит (л/сек)", "approved_resource_l_s": "Утвърден ресурс (л/сек)", "temperature_c": "Температура (°C)", "pressure_level_raw": "Напорно ниво според регистъра", "static_level_raw": "Статично ниво според регистъра", "dynamic_level_raw": "Динамично ниво според регистъра", "ownership_regime": "Режим на собственост на ресурса", "coordinate_status": "Статус на координатите", "coordinate_accuracy": "Точност на координатите", "coordinate_method": "Метод на определяне", "coordinate_note": "Бележка за координатите", "source": "Източник", "source_reference": "Документална референция", "method": "Метод", "status": "Статус", "scope": "Обхват", "note": "Бележка", "precision_scope": "Обхват на координатната точност"};

    const officialRegisterSections = {"bddr_facility_register": {"title": "Регистрация на съоръжението", "fields": ["verified", "matched_rows", "source_date"]}, "bddr_permit_match": {"title": "Възможни съответствия с разрешителни", "warning": "Тези разрешителни са кандидати за съответствие, а не потвърдени разрешителни за конкретното съоръжение.", "fields": ["candidate_permit_numbers", "match_quality"]}, "bddr_permit_reference": {"title": "Документална референция към разрешително", "warning": "Връзката се представя според документираното качество на съответствието.", "fields": ["source_row", "start_date_raw", "issue_date_raw", "end_date_raw", "match_quality", "source_date", "permit_number"]}, "mineral_resource_register": {"title": "Официален регистър на минералните ресурси", "fields": ["allowable_drawdown_raw", "technical_possible_flow_l_s", "source_row", "source_date", "temperature_c", "pressure_level_raw", "approved_resource_l_s", "dynamic_level_raw", "static_level_raw", "ownership_regime"]}, "coordinate_provenance": {"title": "Произход и точност на координатите", "fields": ["coordinate_status", "coordinate_accuracy", "coordinate_method", "coordinate_note", "source", "source_reference", "method", "status", "scope", "note", "precision_scope"]}};

    function safeRegisterValue(value) {

        if (value === null || value === undefined ||
            value === "") return null;

        if (typeof value === "boolean") return value;

        if (typeof value === "number") {
            return Number.isFinite(value) ? value : null;
        }

        if (typeof value === "string") {

            if (value.length > 2000) return null;

            if (
                /(?:^|[\s"'])[A-Za-z]:[\\/]/i.test(value) ||
                /file:\/\/|\/Users\/|\/home\//i.test(value) ||
                /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/i.test(value) ||
                /(?:\+359|00359)\s*[\d\s-]{8,}/.test(value)
            ) return null;

            return value;
        }

        if (Array.isArray(value)) {

            const result = value
                .filter(item =>
                    typeof item === "string" ||
                    typeof item === "number" ||
                    typeof item === "boolean"
                )
                .map(safeRegisterValue)
                .filter(item => item !== null);

            return result.length ? result : null;
        }

        return null;
    }

    function officialRegisterHtml(feature) {

        const properties = feature?.properties || {};

        let html = "";

        for (const [key, config] of Object.entries(
            officialRegisterSections
        )) {

            const source = properties[key];

            if (!source) continue;

            const data = {};

            if (
                key === "coordinate_provenance" &&
                typeof source === "string"
            ) {

                const value = safeRegisterValue(source);

                if (value !== null) data.note = value;

            } else if (
                typeof source === "object" &&
                !Array.isArray(source)
            ) {

                for (const field of config.fields) {

                    const value =
                        safeRegisterValue(source[field]);

                    if (value !== null) {
                        data[field] = value;
                    }
                }
            }

            if (!Object.keys(data).length) continue;

            html +=
                '<details style="margin:8px 0;padding:10px;' +
                'border:1px solid #cbd5e1;border-radius:8px">' +
                '<summary style="cursor:pointer;font-weight:700;' +
                'color:#0f766e">' +
                escapeHtml(config.title) +
                '</summary>';

            if (config.warning) {

                html +=
                    '<p style="font-size:12px;color:#64748b">' +
                    escapeHtml(config.warning) +
                    '</p>';
            }

            html +=
                '<div style="margin-top:8px">' +
                technicalDataHtml(
                    data,
                    officialRegisterLabels
                ) +
                '</div></details>';
        }

        if (!html) return "";

        return '<section class="sondi-passport-section">' +
            '<h3>Допълнителни официални регистри</h3>' +
            html +
            '</section>';
    }


        const unifiedRegisterUiLabels = {"name": "Наименование", "name_bg": "Наименование", "facility": "Съоръжение", "facility_name": "Наименование на съоръжението", "facility_type": "Вид съоръжение", "facility_kind": "Тип съоръжение", "settlement": "Населено място", "municipality": "Община", "district": "Област", "oblast": "Област", "deposit": "Находище", "basin_directorate": "Басейнова дирекция", "registration_number": "Регистрационен номер", "registry_number": "Регистров номер", "facility_registration": "Регистрация на съоръжението", "groundwater_body_code": "Подземно водно тяло", "gwb_code": "Подземно водно тяло", "aquifer": "Водоносен хоризонт", "aquifer_name": "Водоносен хоризонт", "depth_m": "Дълбочина (м)", "total_depth_m": "Обща дълбочина (м)", "facility_depth_m": "Дълбочина (м)", "construction_year": "Година на изграждане", "year": "Година", "year_built": "Година на изграждане", "temperature_c": "Температура (°C)", "static_water_level_m": "Статично водно ниво (м)", "dynamic_water_level_m": "Динамично водно ниво (м)", "average_flow_l_s": "Среден дебит (л/сек)", "maximum_flow_l_s": "Максимален дебит (л/сек)", "technical_possible_discharge_l_s": "Технически възможен дебит (л/сек)", "annual_volume_m3": "Годишно количество (м³)", "permitted_volume_m3": "Разрешено количество (м³)", "authorized_annual_volume_m3": "Разрешено годишно количество (м³)", "water_use_purpose": "Предназначение", "purpose": "Предназначение", "status": "Статус", "operational_status": "Експлоатационен статус", "coordinate_status": "Статус на координатите", "coordinate_accuracy": "Точност на координатите", "source_date": "Дата на източника", "reference_date": "Актуалност на данните", "category": "Категория", "display_category": "Вид на съоръжението", "facility_status": "Състояние на съоръжението", "locality": "Местност", "terrain_elevation_m": "Кота на терена (м)", "elevation_m": "Надморска височина (м)", "coordinate_note": "Бележка за координатите", "coordinate_method": "Метод на определяне на координатите", "source_region": "Регион на източника", "source_register": "Изходен регистър", "source_row": "Ред в изходния регистър", "source_sheet": "Таблица от изходния регистър", "national_register_row": "Ред в националния регистър", "annual_authorized_volume_m3": "Разрешено годишно количество (м³)", "daily_authorized_volume_m3": "Разрешено дневно количество (м³)", "daily_volume_m3": "Дневно количество (м³)", "aquifer_thickness_m": "Мощност на водоносния хоризонт (м)", "canonical_code": "Код на подземното водно тяло", "hydraulic_conductivity_m_day": "Коефициент на филтрация (м/ден)", "transmissivity_m2_day": "Трансмисивност (м²/ден)", "max_discharge_lps": "Максимален дебит (л/сек)", "mean_discharge_lps": "Среден дебит (л/сек)", "mean_flow_l_s": "Среден дебит (л/сек)", "mean_discharge_l_s": "Среден дебит (л/сек)", "average_discharge_l_s": "Среден дебит (л/сек)", "max_flow_l_s": "Максимален дебит (л/сек)", "maximum_discharge_l_s": "Максимален дебит (л/сек)", "technical_possible_flow_l_s": "Технически възможен дебит (л/сек)", "permit_number": "Номер на разрешителното", "permit_number_date": "Номер и дата на разрешителното", "permit_date": "Дата на разрешителното", "start_date": "Начална дата", "end_date_resolved": "Краен срок на разрешителното", "end_date_raw": "Краен срок според изходния регистър", "status_note": "Бележка за статуса", "facility_id": "Идентификатор на съоръжението", "borehole_id": "Идентификатор на сондажа", "national_borehole_id": "Национален идентификатор", "mineral_id": "Идентификатор на минералното съоръжение", "previous_mineral_id": "Предходен идентификатор", "section": "Участък", "source": "Документален източник", "source_url": "Адрес на публичния документ", "mapped_status": "Статус на картографирането", "temperature_class": "Температурен клас", "depth_status": "Статус на данните за дълбочината", "static_level_m": "Статично водно ниво (м)", "dynamic_level_m": "Динамично водно ниво (м)", "water_horizon": "Водоносен хоризонт", "aquifer_horizon": "Водоносен хоризонт", "water_body_code": "Код на водното тяло", "water_type": "Вид на водата", "zone_type": "Тип на зоната", "feature_type": "Вид на обекта", "region_code": "Регионален код", "source_reference": "Документална референция", "latitude_raw": "Географска ширина според източника", "longitude_raw": "Географска дължина според източника", "coordinate_source_column": "Колона на координатите в регистъра", "ownership_regime": "Режим на собственост на ресурса", "ownership_match_level": "Степен на потвърждение на режима"};

    function linkedRegistersHtml(result) {

        let html = "";

        for (const record of result.linkedRegisters || []) {

            const properties =
                record.feature?.properties || {};

            const details = {};

            for (const key of Object.keys(
                unifiedRegisterUiLabels
            )) {

                const value = safeRegisterValue(
                    properties[key]
                );

                if (value !== null) {
                    details[key] = value;
                }
            }

            html +=
                '<details style="margin:8px 0;padding:10px;' +
                'border:1px solid #cbd5e1;border-radius:8px">' +
                '<summary style="cursor:pointer;font-weight:700">' +
                escapeHtml(record.layerName) +
                '</summary>' +
                technicalDataHtml(
                    details,unifiedRegisterUiLabels
                ) +
                officialRegisterHtml(record.feature) +
                '</details>';
        }

        if (result.linkedRegistersLoadFailed) {

            html +=
                '<p>Част от свързаните регистри временно ' +
                'не могат да бъдат заредени.</p>';
        }

        if (!html) return "";

        return '<section class="sondi-passport-section">' +
            '<h3>Свързани официални регистри</h3>' +
            '<p style="font-size:12px;color:#64748b">' +
            'Документално съпоставени записи за същия сондаж. ' +
            'Данните от отделните регистри са запазени разделно.' +
            '</p>' + html + '</section>';
    }


    function coordinateHtml(feature, research) {
        const g = feature?.geometry;
        let lat;
        let lon;

        if (
            g?.type === "Point" &&
            Array.isArray(g.coordinates)
        ) {
            lon = g.coordinates[0];
            lat = g.coordinates[1];
        } else if (research?.coordinates) {
            lat = research.coordinates.latitude;
            lon = research.coordinates.longitude;
        } else if (feature?.properties?.coordinates) {
            lat = feature.properties.coordinates.latitude;
            lon = feature.properties.coordinates.longitude;
        }

        if (
            lat === null ||
            lat === undefined ||
            lat === "" ||
            lon === null ||
            lon === undefined ||
            lon === ""
        ) {
            return "";
        }

        lat = Number(lat);
        lon = Number(lon);

        if (
            !Number.isFinite(lat) ||
            !Number.isFinite(lon) ||
            Math.abs(lat) > 90 ||
            Math.abs(lon) > 180
        ) {
            return "";
        }

        return '<p class="sondi-passport-coordinates">' +
            '<b>Координати:</b> ' +
            escapeHtml(lat.toFixed(7)) + ', ' +
            escapeHtml(lon.toFixed(7)) +
            '</p>';
    }


    // SONDI_FINAL_PUBLIC_PRESENTATION_V1

    function sondiFinalPublicPresentation(root) {

        if(!root || !root.querySelectorAll) return;

        const lists=root.querySelectorAll("dl");

        const normalized=value=>
            String(value||"")
                .replace(/\s+/g," ")
                .trim();

        for(const list of lists){

            const seen=new Set();

            const children=[
                ...list.children
            ];

            for(let i=0;i<children.length-1;i++){

                const term=children[i];
                const value=children[i+1];

                if(
                    term.tagName!=="DT" ||
                    value.tagName!=="DD"
                ) continue;

                // Preserve interactive content
                // and independently cited values.

                if(
                    value.querySelector(
                        "a,table,details,button,svg,ul,ol"
                    )
                ) continue;

                const label=normalized(
                    term.textContent
                );

                const text=normalized(
                    value.textContent
                );

                if(!label||!text) continue;

                const signature=
                    label+"\u0000"+text;

                if(seen.has(signature)){

                    term.remove();
                    value.remove();

                }else{

                    seen.add(signature);
                }

                i++;
            }
        }
    }


    async function open(id, trigger) {
        const entry = entries.get(id);

        if (!entry) return;

        const request = ++activeRequest;

        previousFocus = trigger || document.activeElement;

        const dialog = ensureDialog();

        const title = dialog.querySelector(
            "#sondi-passport-title"
        );

        const subtitle = dialog.querySelector(
            "#sondi-passport-subtitle"
        );

        const body = dialog.querySelector(
            "#sondi-passport-body"
        );

        const p = entry.feature?.properties || {};

        title.textContent =
            p.name_bg ||
            p.name ||
            p.facility_name ||
            p.facility ||
            "Водовземно съоръжение";

        subtitle.textContent = "";

        body.textContent = "Зареждане на информацията...";

        if (!dialog.open) {
            dialog.showModal();
        }

        try {
            const result = await window.sondiBoreholePassport.resolve(
                entry.layer,
                entry.feature
            );

            if (
                request !== activeRequest ||
                !dialog.open
            ) return;

            subtitle.textContent = result.layerName;

            presentationContext =
                window.sondiPassportPresentation.context();


            const content =
                window.sondiPassportPresentation.unifiedPassport(
                    result,
                    entry.feature,
                    ctx => {
                        presentationContext = ctx;
                        return officialRegisterHtml(entry.feature);
                    },
                    ctx => {
                        presentationContext = ctx;
                        return linkedRegistersHtml(result);
                    }
                );

            body.innerHTML = content;
            sondiFinalPublicPresentation(body);



        } catch (error) {
            if (
                request !== activeRequest ||
                !dialog.open
            ) return;

            body.textContent =
                "Информацията не можа да бъде заредена. " +
                "Опитайте отново.";

            console.error(
                "[SONDI] Passport UI error",
                error
            );
        }
    }

    document.addEventListener("click", event => {
        const target = event.target;

        if (!(target instanceof Element)) return;

        const trigger = target.closest(
            "[data-sondi-passport]"
        );

        if (!trigger) return;

        event.preventDefault();
        event.stopPropagation();

        void open(
            trigger.dataset.sondiPassport,
            trigger
        );
    }, true);

    window.sondiPassportUI = Object.freeze({
        button,
        open,
        close
    });
})();

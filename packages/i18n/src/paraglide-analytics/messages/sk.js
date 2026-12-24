/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} Stats_ChannelInputs */
/** @typedef {{}} Stats_Channel_FilterInputs */
/** @typedef {{}} Stats_Channel_Filter_AllInputs */
/** @typedef {{}} Stats_Channel_Filter_GoneInputs */
/** @typedef {{}} Stats_Channels_TitleInputs */
/** @typedef {{}} Stats_DayInputs */
/** @typedef {{}} Stats_EmptyInputs */
/** @typedef {{}} Stats_Empty_FilteredInputs */
/** @typedef {{}} Stats_EngagementsInputs */
/** @typedef {{}} Stats_Engagements_HintInputs */
/** @typedef {{}} Stats_Follower_ChangeInputs */
/** @typedef {{}} Stats_Follower_Change_HintInputs */
/** @typedef {{}} Stats_FollowersInputs */
/** @typedef {{}} Stats_Load_FailedInputs */
/** @typedef {{}} Stats_No_AccessInputs */
/** @typedef {{}} Stats_Open_PostInputs */
/** @typedef {{}} Stats_Per_Day_TitleInputs */
/** @typedef {{ count: NonNullable<unknown>, day: NonNullable<unknown> }} Stats_Per_Day_ValueInputs */
/** @typedef {{}} Stats_PostInputs */
/** @typedef {{}} Stats_PublishedInputs */
/** @typedef {{}} Stats_Published_AtInputs */
/** @typedef {{}} Stats_Published_HintInputs */
/** @typedef {{ count: NonNullable<unknown> }} Stats_Range_DaysInputs */
/** @typedef {{}} Stats_Range_LabelInputs */
/** @typedef {{ from: NonNullable<unknown>, to: NonNullable<unknown> }} Stats_Range_NoteInputs */
/** @typedef {{}} Stats_RateInputs */
/** @typedef {{}} Stats_Rate_HintInputs */
/** @typedef {{}} Stats_Show_TableInputs */
/** @typedef {{}} Stats_Top_TitleInputs */
/** @typedef {{}} Stats_Trend_GapInputs */
/** @typedef {{}} Stats_Trend_NoneInputs */
/** @typedef {{ unit: NonNullable<unknown> }} Stats_Trend_NoteInputs */
/** @typedef {{}} Stats_Trend_NothingInputs */
/** @typedef {{ from: NonNullable<unknown>, to: NonNullable<unknown> }} Stats_Trend_SpanInputs */
/** @typedef {{ unit: NonNullable<unknown> }} Stats_Trend_TitleInputs */
/** @typedef {{}} Stats_Trend_WhenInputs */
/** @typedef {{ type: NonNullable<unknown> }} Stats_TypeInputs */
/** @typedef {{}} Stats_Type_FilterInputs */
/** @typedef {{}} Stats_Type_Filter_AllInputs */
/** @typedef {{}} Stats_ViewsInputs */
/** @typedef {{}} Stats_Views_HintInputs */
import * as __paraglideRegistry from "../registry.js"


export const stats_channel = /** @type {(inputs: Stats_ChannelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanál`)
};

export const stats_channel_filter = /** @type {(inputs: Stats_Channel_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Filtrovať podľa kanála`)
};

export const stats_channel_filter_all = /** @type {(inputs: Stats_Channel_Filter_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Všetky kanály`)
};

export const stats_channel_filter_gone = /** @type {(inputs: Stats_Channel_Filter_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vybraný kanál`)
};

export const stats_channels_title = /** @type {(inputs: Stats_Channels_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanály`)
};

export const stats_day = /** @type {(inputs: Stats_DayInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Deň`)
};

export const stats_empty = /** @type {(inputs: Stats_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V tomto období sa nič neuverejnilo.`)
};

export const stats_empty_filtered = /** @type {(inputs: Stats_Empty_FilteredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V tomto období nič nezodpovedá týmto filtrom.`)
};

export const stats_engagements = /** @type {(inputs: Stats_EngagementsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Interakcie`)
};

export const stats_engagements_hint = /** @type {(inputs: Stats_Engagements_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Páči sa mi, reposty, odpovede, citácie, komentáre, zdieľania, reakcie, záložky a uloženia.`)
};

export const stats_follower_change = /** @type {(inputs: Stats_Follower_ChangeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zmena sledovateľov`)
};

export const stats_follower_change_hint = /** @type {(inputs: Stats_Follower_Change_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanály, ktoré uvádzajú svojich sledovateľov, za toto obdobie.`)
};

export const stats_followers = /** @type {(inputs: Stats_FollowersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sledovatelia`)
};

export const stats_load_failed = /** @type {(inputs: Stats_Load_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Štatistiky sa nepodarilo načítať. Skúste to znova.`)
};

export const stats_no_access = /** @type {(inputs: Stats_No_AccessInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`S vašou rolou v tomto pracovnom priestore štatistiky nevidíte. Obráťte sa na administrátora.`)
};

export const stats_open_post = /** @type {(inputs: Stats_Open_PostInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Otvoriť príspevok`)
};

export const stats_per_day_title = /** @type {(inputs: Stats_Per_Day_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uverejnené podľa dní`)
};

export const stats_per_day_value = /** @type {(inputs: Stats_Per_Day_ValueInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.day}: ${i?.count} uverejnenie`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.day}: ${i?.count} uverejnenia`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.day}: ${i?.count} uverejnenia`);
	return /** @type {LocalizedString} */ (`${i?.day}: ${i?.count} uverejnení`)
};

export const stats_post = /** @type {(inputs: Stats_PostInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok`)
};

export const stats_published = /** @type {(inputs: Stats_PublishedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uverejnené`)
};

export const stats_published_at = /** @type {(inputs: Stats_Published_AtInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uverejnené`)
};

export const stats_published_hint = /** @type {(inputs: Stats_Published_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok na troch kanáloch sa počíta trikrát.`)
};

export const stats_range_days = /** @type {(inputs: Stats_Range_DaysInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Posledný ${i?.count} deň`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Posledné ${i?.count} dni`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Posledného ${i?.count} dňa`);
	return /** @type {LocalizedString} */ (`Posledných ${i?.count} dní`)
};

export const stats_range_label = /** @type {(inputs: Stats_Range_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obdobie`)
};

export const stats_range_note = /** @type {(inputs: Stats_Range_NoteInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.from} – ${i?.to} (UTC), podľa dátumu uverejnenia`)
};

export const stats_rate = /** @type {(inputs: Stats_RateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Miera interakcie`)
};

export const stats_rate_hint = /** @type {(inputs: Stats_Rate_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Interakcie na jedno zobrazenie, len z príspevkov, ktoré uvádzajú oboje.`)
};

export const stats_show_table = /** @type {(inputs: Stats_Show_TableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobraziť ako tabuľku`)
};

export const stats_top_title = /** @type {(inputs: Stats_Top_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Najúspešnejšie príspevky`)
};

export const stats_trend_gap = /** @type {(inputs: Stats_Trend_GapInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Niečo sa uverejnilo, no číslo chýba: ešte sa nenačítalo alebo ho sieť neuvádza.`)
};

export const stats_trend_none = /** @type {(inputs: Stats_Trend_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Za toto obdobie čísla chýbajú: ešte sa nenačítali alebo ich siete neuvádzajú.`)
};

export const stats_trend_note = /** @type {(inputs: Stats_Trend_NoteInputs) => LocalizedString} */ (i) => {
	if (i?.unit === "week") return /** @type {LocalizedString} */ (`Každý stĺpec sčítava najnovšie čísla toho, čo sa vtedy uverejnilo. Novším príspevkom čísla ešte rastú: Kronaut ich načítava najviac 30 dní. Prvý stĺpec môže zahŕňať menej ako sedem dní.`);
	return /** @type {LocalizedString} */ (`Každý stĺpec sčítava najnovšie čísla toho, čo sa vtedy uverejnilo. Novším príspevkom čísla ešte rastú: Kronaut ich načítava najviac 30 dní.`)
};

export const stats_trend_nothing = /** @type {(inputs: Stats_Trend_NothingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nič sa neuverejnilo`)
};

export const stats_trend_span = /** @type {(inputs: Stats_Trend_SpanInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.from} – ${i?.to}`)
};

export const stats_trend_title = /** @type {(inputs: Stats_Trend_TitleInputs) => LocalizedString} */ (i) => {
	if (i?.unit === "week") return /** @type {LocalizedString} */ (`Výsledky podľa týždňa uverejnenia`);
	return /** @type {LocalizedString} */ (`Výsledky podľa dňa uverejnenia`)
};

export const stats_trend_when = /** @type {(inputs: Stats_Trend_WhenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Dátum uverejnenia`)
};

export const stats_type = /** @type {(inputs: Stats_TypeInputs) => LocalizedString} */ (i) => {
	if (i?.type === "post") return /** @type {LocalizedString} */ (`Príspevok`);
	if (i?.type === "image") return /** @type {LocalizedString} */ (`Obrázok`);
	if (i?.type === "carousel") return /** @type {LocalizedString} */ (`Karusel`);
	if (i?.type === "reel") return /** @type {LocalizedString} */ (`Reel`);
	if (i?.type === "video") return /** @type {LocalizedString} */ (`Video`);
	if (i?.type === "pin") return /** @type {LocalizedString} */ (`Pin`);
	if (i?.type === "message") return /** @type {LocalizedString} */ (`Správa`);
	if (i?.type === "media") return /** @type {LocalizedString} */ (`Správa s médiami`);
	return /** @type {LocalizedString} */ (`${i?.type}`)
};

export const stats_type_filter = /** @type {(inputs: Stats_Type_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Filtrovať podľa typu príspevku`)
};

export const stats_type_filter_all = /** @type {(inputs: Stats_Type_Filter_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Všetky typy príspevkov`)
};

export const stats_views = /** @type {(inputs: Stats_ViewsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobrazenia`)
};

export const stats_views_hint = /** @type {(inputs: Stats_Views_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Len zo sietí, ktoré uvádzajú zobrazenia.`)
};
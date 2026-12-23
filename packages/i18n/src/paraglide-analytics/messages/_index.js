import { getLocale, experimentalStaticLocale } from "../runtime.js"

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
import * as __en from "./en.js"
import * as __sk from "./sk.js"
import * as __cs from "./cs.js"
/**
* | output |
* | --- |
* | "Channel" |
*
* @param {Stats_ChannelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_channel = /** @type {((inputs?: Stats_ChannelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_ChannelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_channel(inputs)
	if (locale === "cs") return __cs.stats_channel(inputs)
	return __en.stats_channel(inputs)
});
/**
* | output |
* | --- |
* | "Filter by channel" |
*
* @param {Stats_Channel_FilterInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_channel_filter = /** @type {((inputs?: Stats_Channel_FilterInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Channel_FilterInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_channel_filter(inputs)
	if (locale === "cs") return __cs.stats_channel_filter(inputs)
	return __en.stats_channel_filter(inputs)
});
/**
* | output |
* | --- |
* | "All channels" |
*
* @param {Stats_Channel_Filter_AllInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_channel_filter_all = /** @type {((inputs?: Stats_Channel_Filter_AllInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Channel_Filter_AllInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_channel_filter_all(inputs)
	if (locale === "cs") return __cs.stats_channel_filter_all(inputs)
	return __en.stats_channel_filter_all(inputs)
});
/**
* | output |
* | --- |
* | "Selected channel" |
*
* @param {Stats_Channel_Filter_GoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_channel_filter_gone = /** @type {((inputs?: Stats_Channel_Filter_GoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Channel_Filter_GoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_channel_filter_gone(inputs)
	if (locale === "cs") return __cs.stats_channel_filter_gone(inputs)
	return __en.stats_channel_filter_gone(inputs)
});
/**
* | output |
* | --- |
* | "Channels" |
*
* @param {Stats_Channels_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_channels_title = /** @type {((inputs?: Stats_Channels_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Channels_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_channels_title(inputs)
	if (locale === "cs") return __cs.stats_channels_title(inputs)
	return __en.stats_channels_title(inputs)
});
/**
* | output |
* | --- |
* | "Day" |
*
* @param {Stats_DayInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_day = /** @type {((inputs?: Stats_DayInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_DayInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_day(inputs)
	if (locale === "cs") return __cs.stats_day(inputs)
	return __en.stats_day(inputs)
});
/**
* | output |
* | --- |
* | "Nothing was published in this period." |
*
* @param {Stats_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_empty = /** @type {((inputs?: Stats_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_empty(inputs)
	if (locale === "cs") return __cs.stats_empty(inputs)
	return __en.stats_empty(inputs)
});
/**
* | output |
* | --- |
* | "Nothing matches these filters in this period." |
*
* @param {Stats_Empty_FilteredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_empty_filtered = /** @type {((inputs?: Stats_Empty_FilteredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Empty_FilteredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_empty_filtered(inputs)
	if (locale === "cs") return __cs.stats_empty_filtered(inputs)
	return __en.stats_empty_filtered(inputs)
});
/**
* | output |
* | --- |
* | "Engagements" |
*
* @param {Stats_EngagementsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_engagements = /** @type {((inputs?: Stats_EngagementsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_EngagementsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_engagements(inputs)
	if (locale === "cs") return __cs.stats_engagements(inputs)
	return __en.stats_engagements(inputs)
});
/**
* | output |
* | --- |
* | "Likes, reposts, replies, quotes, comments, shares, reactions, bookmarks and saves." |
*
* @param {Stats_Engagements_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_engagements_hint = /** @type {((inputs?: Stats_Engagements_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Engagements_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_engagements_hint(inputs)
	if (locale === "cs") return __cs.stats_engagements_hint(inputs)
	return __en.stats_engagements_hint(inputs)
});
/**
* | output |
* | --- |
* | "Follower change" |
*
* @param {Stats_Follower_ChangeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_follower_change = /** @type {((inputs?: Stats_Follower_ChangeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Follower_ChangeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_follower_change(inputs)
	if (locale === "cs") return __cs.stats_follower_change(inputs)
	return __en.stats_follower_change(inputs)
});
/**
* | output |
* | --- |
* | "Channels that report their followers, over this period." |
*
* @param {Stats_Follower_Change_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_follower_change_hint = /** @type {((inputs?: Stats_Follower_Change_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Follower_Change_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_follower_change_hint(inputs)
	if (locale === "cs") return __cs.stats_follower_change_hint(inputs)
	return __en.stats_follower_change_hint(inputs)
});
/**
* | output |
* | --- |
* | "Followers" |
*
* @param {Stats_FollowersInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_followers = /** @type {((inputs?: Stats_FollowersInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_FollowersInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_followers(inputs)
	if (locale === "cs") return __cs.stats_followers(inputs)
	return __en.stats_followers(inputs)
});
/**
* | output |
* | --- |
* | "The statistics couldn't be loaded. Try again." |
*
* @param {Stats_Load_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_load_failed = /** @type {((inputs?: Stats_Load_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Load_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_load_failed(inputs)
	if (locale === "cs") return __cs.stats_load_failed(inputs)
	return __en.stats_load_failed(inputs)
});
/**
* | output |
* | --- |
* | "Your role can't see statistics in this workspace. Ask an admin." |
*
* @param {Stats_No_AccessInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_no_access = /** @type {((inputs?: Stats_No_AccessInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_No_AccessInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_no_access(inputs)
	if (locale === "cs") return __cs.stats_no_access(inputs)
	return __en.stats_no_access(inputs)
});
/**
* | output |
* | --- |
* | "Open the post" |
*
* @param {Stats_Open_PostInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_open_post = /** @type {((inputs?: Stats_Open_PostInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Open_PostInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_open_post(inputs)
	if (locale === "cs") return __cs.stats_open_post(inputs)
	return __en.stats_open_post(inputs)
});
/**
* | output |
* | --- |
* | "Published per day" |
*
* @param {Stats_Per_Day_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_per_day_title = /** @type {((inputs?: Stats_Per_Day_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Per_Day_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_per_day_title(inputs)
	if (locale === "cs") return __cs.stats_per_day_title(inputs)
	return __en.stats_per_day_title(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{day}: {count} published" |
* | * | "{day}: {count} published" |
*
* @param {Stats_Per_Day_ValueInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_per_day_value = /** @type {((inputs: Stats_Per_Day_ValueInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Per_Day_ValueInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_per_day_value(inputs)
	if (locale === "cs") return __cs.stats_per_day_value(inputs)
	return __en.stats_per_day_value(inputs)
});
/**
* | output |
* | --- |
* | "Post" |
*
* @param {Stats_PostInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_post = /** @type {((inputs?: Stats_PostInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_PostInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_post(inputs)
	if (locale === "cs") return __cs.stats_post(inputs)
	return __en.stats_post(inputs)
});
/**
* | output |
* | --- |
* | "Published" |
*
* @param {Stats_PublishedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_published = /** @type {((inputs?: Stats_PublishedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_PublishedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_published(inputs)
	if (locale === "cs") return __cs.stats_published(inputs)
	return __en.stats_published(inputs)
});
/**
* | output |
* | --- |
* | "Published at" |
*
* @param {Stats_Published_AtInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_published_at = /** @type {((inputs?: Stats_Published_AtInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Published_AtInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_published_at(inputs)
	if (locale === "cs") return __cs.stats_published_at(inputs)
	return __en.stats_published_at(inputs)
});
/**
* | output |
* | --- |
* | "A post on three channels counts three times." |
*
* @param {Stats_Published_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_published_hint = /** @type {((inputs?: Stats_Published_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Published_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_published_hint(inputs)
	if (locale === "cs") return __cs.stats_published_hint(inputs)
	return __en.stats_published_hint(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "Last {count} day" |
* | * | "Last {count} days" |
*
* @param {Stats_Range_DaysInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_range_days = /** @type {((inputs: Stats_Range_DaysInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Range_DaysInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_range_days(inputs)
	if (locale === "cs") return __cs.stats_range_days(inputs)
	return __en.stats_range_days(inputs)
});
/**
* | output |
* | --- |
* | "Period" |
*
* @param {Stats_Range_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_range_label = /** @type {((inputs?: Stats_Range_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Range_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_range_label(inputs)
	if (locale === "cs") return __cs.stats_range_label(inputs)
	return __en.stats_range_label(inputs)
});
/**
* | output |
* | --- |
* | "{from} – {to} (UTC), by publish date" |
*
* @param {Stats_Range_NoteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_range_note = /** @type {((inputs: Stats_Range_NoteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Range_NoteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_range_note(inputs)
	if (locale === "cs") return __cs.stats_range_note(inputs)
	return __en.stats_range_note(inputs)
});
/**
* | output |
* | --- |
* | "Engagement rate" |
*
* @param {Stats_RateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_rate = /** @type {((inputs?: Stats_RateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_RateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_rate(inputs)
	if (locale === "cs") return __cs.stats_rate(inputs)
	return __en.stats_rate(inputs)
});
/**
* | output |
* | --- |
* | "Engagements per view, only from posts that report both." |
*
* @param {Stats_Rate_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_rate_hint = /** @type {((inputs?: Stats_Rate_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Rate_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_rate_hint(inputs)
	if (locale === "cs") return __cs.stats_rate_hint(inputs)
	return __en.stats_rate_hint(inputs)
});
/**
* | output |
* | --- |
* | "Show as a table" |
*
* @param {Stats_Show_TableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_show_table = /** @type {((inputs?: Stats_Show_TableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Show_TableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_show_table(inputs)
	if (locale === "cs") return __cs.stats_show_table(inputs)
	return __en.stats_show_table(inputs)
});
/**
* | output |
* | --- |
* | "Top posts" |
*
* @param {Stats_Top_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_top_title = /** @type {((inputs?: Stats_Top_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Top_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_top_title(inputs)
	if (locale === "cs") return __cs.stats_top_title(inputs)
	return __en.stats_top_title(inputs)
});
/**
* | output |
* | --- |
* | "Something was published, but there is no number for it: not read yet, or not reported by the network." |
*
* @param {Stats_Trend_GapInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_trend_gap = /** @type {((inputs?: Stats_Trend_GapInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Trend_GapInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_trend_gap(inputs)
	if (locale === "cs") return __cs.stats_trend_gap(inputs)
	return __en.stats_trend_gap(inputs)
});
/**
* | output |
* | --- |
* | "There are no numbers for this period: not read yet, or not reported by the networks." |
*
* @param {Stats_Trend_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_trend_none = /** @type {((inputs?: Stats_Trend_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Trend_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_trend_none(inputs)
	if (locale === "cs") return __cs.stats_trend_none(inputs)
	return __en.stats_trend_none(inputs)
});
/**
* | unit | output |
* | --- | --- |
* | "week" | "Each bar adds up the latest numbers of what was published then. Newer posts are still growing: Kronaut reads their numbers for up to 30 days. The first bar c..." |
* | * | "Each bar adds up the latest numbers of what was published then. Newer posts are still growing: Kronaut reads their numbers for up to 30 days." |
*
* @param {Stats_Trend_NoteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_trend_note = /** @type {((inputs: Stats_Trend_NoteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Trend_NoteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_trend_note(inputs)
	if (locale === "cs") return __cs.stats_trend_note(inputs)
	return __en.stats_trend_note(inputs)
});
/**
* | output |
* | --- |
* | "Nothing published" |
*
* @param {Stats_Trend_NothingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_trend_nothing = /** @type {((inputs?: Stats_Trend_NothingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Trend_NothingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_trend_nothing(inputs)
	if (locale === "cs") return __cs.stats_trend_nothing(inputs)
	return __en.stats_trend_nothing(inputs)
});
/**
* | output |
* | --- |
* | "{from} – {to}" |
*
* @param {Stats_Trend_SpanInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_trend_span = /** @type {((inputs: Stats_Trend_SpanInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Trend_SpanInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_trend_span(inputs)
	if (locale === "cs") return __cs.stats_trend_span(inputs)
	return __en.stats_trend_span(inputs)
});
/**
* | unit | output |
* | --- | --- |
* | "week" | "Results by publish week" |
* | * | "Results by publish day" |
*
* @param {Stats_Trend_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_trend_title = /** @type {((inputs: Stats_Trend_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Trend_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_trend_title(inputs)
	if (locale === "cs") return __cs.stats_trend_title(inputs)
	return __en.stats_trend_title(inputs)
});
/**
* | output |
* | --- |
* | "Published on" |
*
* @param {Stats_Trend_WhenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_trend_when = /** @type {((inputs?: Stats_Trend_WhenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Trend_WhenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_trend_when(inputs)
	if (locale === "cs") return __cs.stats_trend_when(inputs)
	return __en.stats_trend_when(inputs)
});
/**
* | type | output |
* | --- | --- |
* | "post" | "Post" |
* | "image" | "Image" |
* | "carousel" | "Carousel" |
* | "reel" | "Reel" |
* | "video" | "Video" |
* | "pin" | "Pin" |
* | "message" | "Message" |
* | "media" | "Message with media" |
* | * | "{type}" |
*
* @param {Stats_TypeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_type = /** @type {((inputs: Stats_TypeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_TypeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_type(inputs)
	if (locale === "cs") return __cs.stats_type(inputs)
	return __en.stats_type(inputs)
});
/**
* | output |
* | --- |
* | "Filter by post type" |
*
* @param {Stats_Type_FilterInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_type_filter = /** @type {((inputs?: Stats_Type_FilterInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Type_FilterInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_type_filter(inputs)
	if (locale === "cs") return __cs.stats_type_filter(inputs)
	return __en.stats_type_filter(inputs)
});
/**
* | output |
* | --- |
* | "All post types" |
*
* @param {Stats_Type_Filter_AllInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_type_filter_all = /** @type {((inputs?: Stats_Type_Filter_AllInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Type_Filter_AllInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_type_filter_all(inputs)
	if (locale === "cs") return __cs.stats_type_filter_all(inputs)
	return __en.stats_type_filter_all(inputs)
});
/**
* | output |
* | --- |
* | "Views" |
*
* @param {Stats_ViewsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_views = /** @type {((inputs?: Stats_ViewsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_ViewsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_views(inputs)
	if (locale === "cs") return __cs.stats_views(inputs)
	return __en.stats_views(inputs)
});
/**
* | output |
* | --- |
* | "Only from networks that report views." |
*
* @param {Stats_Views_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const stats_views_hint = /** @type {((inputs?: Stats_Views_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Stats_Views_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.stats_views_hint(inputs)
	if (locale === "cs") return __cs.stats_views_hint(inputs)
	return __en.stats_views_hint(inputs)
});
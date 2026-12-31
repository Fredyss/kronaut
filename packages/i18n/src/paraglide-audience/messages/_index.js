import { getLocale, experimentalStaticLocale } from "../runtime.js"

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} Audience_AllInputs */
/** @typedef {{}} Audience_All_ChannelsInputs */
/** @typedef {{}} Audience_AnswerInputs */
/** @typedef {{}} Audience_ChangedInputs */
/** @typedef {{}} Audience_Channel_GoneInputs */
/** @typedef {{}} Audience_Channel_ItselfInputs */
/** @typedef {{}} Audience_CheckInputs */
/** @typedef {{}} Audience_Check_DoneInputs */
/** @typedef {{}} Audience_Check_NothingInputs */
/** @typedef {{}} Audience_Check_RecentInputs */
/** @typedef {{}} Audience_Check_ReconnectInputs */
/** @typedef {{}} Audience_Check_SlowInputs */
/** @typedef {{ when: NonNullable<unknown> }} Audience_CheckedInputs */
/** @typedef {{}} Audience_CheckingInputs */
/** @typedef {{}} Audience_Empty_BodyInputs */
/** @typedef {{}} Audience_Empty_FilterInputs */
/** @typedef {{}} Audience_Empty_TitleInputs */
/** @typedef {{ network: NonNullable<unknown> }} Audience_EndedInputs */
/** @typedef {{}} Audience_Filter_ChannelInputs */
/** @typedef {{}} Audience_Filter_StateInputs */
/** @typedef {{}} Audience_GoneInputs */
/** @typedef {{}} Audience_Hidden_PostInputs */
/** @typedef {{}} Audience_Load_FailedInputs */
/** @typedef {{}} Audience_Mark_DoneInputs */
/** @typedef {{}} Audience_Mark_UndoneInputs */
/** @typedef {{}} Audience_MoreInputs */
/** @typedef {{ network: NonNullable<unknown> }} Audience_More_On_NetworkInputs */
/** @typedef {{}} Audience_Never_CheckedInputs */
/** @typedef {{}} Audience_No_Channels_BodyInputs */
/** @typedef {{}} Audience_No_Channels_TitleInputs */
/** @typedef {{}} Audience_NoneInputs */
/** @typedef {{ network: NonNullable<unknown> }} Audience_On_NetworkInputs */
/** @typedef {{ network: NonNullable<unknown> }} Audience_OpenInputs */
/** @typedef {{ network: NonNullable<unknown> }} Audience_Post_GoneInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Audience_ReconnectInputs */
/** @typedef {{}} Audience_RemoveInputs */
/** @typedef {{}} Audience_Remove_AskInputs */
/** @typedef {{ network: NonNullable<unknown> }} Audience_Remove_BodyInputs */
/** @typedef {{}} Audience_Remove_KeepInputs */
/** @typedef {{}} Audience_Remove_TitleInputs */
/** @typedef {{}} Audience_RemovedInputs */
/** @typedef {{}} Audience_SomeoneInputs */
/** @typedef {{}} Audience_State_AnsweredInputs */
/** @typedef {{}} Audience_State_DoneInputs */
/** @typedef {{}} Audience_State_NewInputs */
/** @typedef {{}} Audience_Text_ChangedInputs */
/** @typedef {{}} Audience_To_ChannelsInputs */
/** @typedef {{}} Audience_UnderInputs */
/** @typedef {{}} Audience_UntitledInputs */
import * as __en from "./en.js"
import * as __sk from "./sk.js"
import * as __cs from "./cs.js"
/**
* | output |
* | --- |
* | "All comments" |
*
* @param {Audience_AllInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_all = /** @type {((inputs?: Audience_AllInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_AllInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_all(inputs)
	if (locale === "cs") return __cs.audience_all(inputs)
	return __en.audience_all(inputs)
});
/**
* | output |
* | --- |
* | "All channels" |
*
* @param {Audience_All_ChannelsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_all_channels = /** @type {((inputs?: Audience_All_ChannelsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_All_ChannelsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_all_channels(inputs)
	if (locale === "cs") return __cs.audience_all_channels(inputs)
	return __en.audience_all_channels(inputs)
});
/**
* | output |
* | --- |
* | "Your answer" |
*
* @param {Audience_AnswerInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_answer = /** @type {((inputs?: Audience_AnswerInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_AnswerInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_answer(inputs)
	if (locale === "cs") return __cs.audience_answer(inputs)
	return __en.audience_answer(inputs)
});
/**
* | output |
* | --- |
* | "Changed by its writer" |
*
* @param {Audience_ChangedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_changed = /** @type {((inputs?: Audience_ChangedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_ChangedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_changed(inputs)
	if (locale === "cs") return __cs.audience_changed(inputs)
	return __en.audience_changed(inputs)
});
/**
* | output |
* | --- |
* | "Unknown channel" |
*
* @param {Audience_Channel_GoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_channel_gone = /** @type {((inputs?: Audience_Channel_GoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Channel_GoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_channel_gone(inputs)
	if (locale === "cs") return __cs.audience_channel_gone(inputs)
	return __en.audience_channel_gone(inputs)
});
/**
* | output |
* | --- |
* | "Your channel" |
*
* @param {Audience_Channel_ItselfInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_channel_itself = /** @type {((inputs?: Audience_Channel_ItselfInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Channel_ItselfInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_channel_itself(inputs)
	if (locale === "cs") return __cs.audience_channel_itself(inputs)
	return __en.audience_channel_itself(inputs)
});
/**
* | output |
* | --- |
* | "Check now" |
*
* @param {Audience_CheckInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_check = /** @type {((inputs?: Audience_CheckInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_CheckInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_check(inputs)
	if (locale === "cs") return __cs.audience_check(inputs)
	return __en.audience_check(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut is reading the comments. New ones show up here by themselves." |
*
* @param {Audience_Check_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_check_done = /** @type {((inputs?: Audience_Check_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Check_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_check_done(inputs)
	if (locale === "cs") return __cs.audience_check_done(inputs)
	return __en.audience_check_done(inputs)
});
/**
* | output |
* | --- |
* | "There is no live post from the last 30 days to check." |
*
* @param {Audience_Check_NothingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_check_nothing = /** @type {((inputs?: Audience_Check_NothingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Check_NothingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_check_nothing(inputs)
	if (locale === "cs") return __cs.audience_check_nothing(inputs)
	return __en.audience_check_nothing(inputs)
});
/**
* | output |
* | --- |
* | "These comments were checked a moment ago. Try again in a few minutes." |
*
* @param {Audience_Check_RecentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_check_recent = /** @type {((inputs?: Audience_Check_RecentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Check_RecentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_check_recent(inputs)
	if (locale === "cs") return __cs.audience_check_recent(inputs)
	return __en.audience_check_recent(inputs)
});
/**
* | output |
* | --- |
* | "Connect the channel again first. Until then Kronaut can't read its comments." |
*
* @param {Audience_Check_ReconnectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_check_reconnect = /** @type {((inputs?: Audience_Check_ReconnectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Check_ReconnectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_check_reconnect(inputs)
	if (locale === "cs") return __cs.audience_check_reconnect(inputs)
	return __en.audience_check_reconnect(inputs)
});
/**
* | output |
* | --- |
* | "This takes longer than usual. New comments will show up here by themselves." |
*
* @param {Audience_Check_SlowInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_check_slow = /** @type {((inputs?: Audience_Check_SlowInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Check_SlowInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_check_slow(inputs)
	if (locale === "cs") return __cs.audience_check_slow(inputs)
	return __en.audience_check_slow(inputs)
});
/**
* | output |
* | --- |
* | "Last checked {when}" |
*
* @param {Audience_CheckedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_checked = /** @type {((inputs: Audience_CheckedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_CheckedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_checked(inputs)
	if (locale === "cs") return __cs.audience_checked(inputs)
	return __en.audience_checked(inputs)
});
/**
* | output |
* | --- |
* | "Checking…" |
*
* @param {Audience_CheckingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_checking = /** @type {((inputs?: Audience_CheckingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_CheckingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_checking(inputs)
	if (locale === "cs") return __cs.audience_checking(inputs)
	return __en.audience_checking(inputs)
});
/**
* | output |
* | --- |
* | "What people write under your live posts shows up here." |
*
* @param {Audience_Empty_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_empty_body = /** @type {((inputs?: Audience_Empty_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Empty_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_empty_body(inputs)
	if (locale === "cs") return __cs.audience_empty_body(inputs)
	return __en.audience_empty_body(inputs)
});
/**
* | output |
* | --- |
* | "No comment matches these filters." |
*
* @param {Audience_Empty_FilterInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_empty_filter = /** @type {((inputs?: Audience_Empty_FilterInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Empty_FilterInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_empty_filter(inputs)
	if (locale === "cs") return __cs.audience_empty_filter(inputs)
	return __en.audience_empty_filter(inputs)
});
/**
* | output |
* | --- |
* | "No comments here" |
*
* @param {Audience_Empty_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_empty_title = /** @type {((inputs?: Audience_Empty_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Empty_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_empty_title(inputs)
	if (locale === "cs") return __cs.audience_empty_title(inputs)
	return __en.audience_empty_title(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut reads comments for 30 days after a post goes live. Later ones are on {network}." |
*
* @param {Audience_EndedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_ended = /** @type {((inputs: Audience_EndedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_EndedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_ended(inputs)
	if (locale === "cs") return __cs.audience_ended(inputs)
	return __en.audience_ended(inputs)
});
/**
* | output |
* | --- |
* | "Channel" |
*
* @param {Audience_Filter_ChannelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_filter_channel = /** @type {((inputs?: Audience_Filter_ChannelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Filter_ChannelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_filter_channel(inputs)
	if (locale === "cs") return __cs.audience_filter_channel(inputs)
	return __en.audience_filter_channel(inputs)
});
/**
* | output |
* | --- |
* | "Status" |
*
* @param {Audience_Filter_StateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_filter_state = /** @type {((inputs?: Audience_Filter_StateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Filter_StateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_filter_state(inputs)
	if (locale === "cs") return __cs.audience_filter_state(inputs)
	return __en.audience_filter_state(inputs)
});
/**
* | output |
* | --- |
* | "This comment is no longer there." |
*
* @param {Audience_GoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_gone = /** @type {((inputs?: Audience_GoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_GoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_gone(inputs)
	if (locale === "cs") return __cs.audience_gone(inputs)
	return __en.audience_gone(inputs)
});
/**
* | output |
* | --- |
* | "A post that also goes to channels you can't see" |
*
* @param {Audience_Hidden_PostInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_hidden_post = /** @type {((inputs?: Audience_Hidden_PostInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Hidden_PostInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_hidden_post(inputs)
	if (locale === "cs") return __cs.audience_hidden_post(inputs)
	return __en.audience_hidden_post(inputs)
});
/**
* | output |
* | --- |
* | "The comments could not be loaded. Try again." |
*
* @param {Audience_Load_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_load_failed = /** @type {((inputs?: Audience_Load_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Load_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_load_failed(inputs)
	if (locale === "cs") return __cs.audience_load_failed(inputs)
	return __en.audience_load_failed(inputs)
});
/**
* | output |
* | --- |
* | "Mark as done" |
*
* @param {Audience_Mark_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_mark_done = /** @type {((inputs?: Audience_Mark_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Mark_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_mark_done(inputs)
	if (locale === "cs") return __cs.audience_mark_done(inputs)
	return __en.audience_mark_done(inputs)
});
/**
* | output |
* | --- |
* | "Not done yet" |
*
* @param {Audience_Mark_UndoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_mark_undone = /** @type {((inputs?: Audience_Mark_UndoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Mark_UndoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_mark_undone(inputs)
	if (locale === "cs") return __cs.audience_mark_undone(inputs)
	return __en.audience_mark_undone(inputs)
});
/**
* | output |
* | --- |
* | "Show more" |
*
* @param {Audience_MoreInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_more = /** @type {((inputs?: Audience_MoreInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_MoreInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_more(inputs)
	if (locale === "cs") return __cs.audience_more(inputs)
	return __en.audience_more(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut doesn't show every comment under this post. The rest is on {network}." |
*
* @param {Audience_More_On_NetworkInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_more_on_network = /** @type {((inputs: Audience_More_On_NetworkInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_More_On_NetworkInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_more_on_network(inputs)
	if (locale === "cs") return __cs.audience_more_on_network(inputs)
	return __en.audience_more_on_network(inputs)
});
/**
* | output |
* | --- |
* | "Not checked yet" |
*
* @param {Audience_Never_CheckedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_never_checked = /** @type {((inputs?: Audience_Never_CheckedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Never_CheckedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_never_checked(inputs)
	if (locale === "cs") return __cs.audience_never_checked(inputs)
	return __en.audience_never_checked(inputs)
});
/**
* | output |
* | --- |
* | "Connect an Instagram channel and the comments under its posts show up here." |
*
* @param {Audience_No_Channels_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_no_channels_body = /** @type {((inputs?: Audience_No_Channels_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_No_Channels_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_no_channels_body(inputs)
	if (locale === "cs") return __cs.audience_no_channels_body(inputs)
	return __en.audience_no_channels_body(inputs)
});
/**
* | output |
* | --- |
* | "Comments from Instagram, in one place" |
*
* @param {Audience_No_Channels_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_no_channels_title = /** @type {((inputs?: Audience_No_Channels_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_No_Channels_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_no_channels_title(inputs)
	if (locale === "cs") return __cs.audience_no_channels_title(inputs)
	return __en.audience_no_channels_title(inputs)
});
/**
* | output |
* | --- |
* | "There are no comments to show." |
*
* @param {Audience_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_none = /** @type {((inputs?: Audience_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_none(inputs)
	if (locale === "cs") return __cs.audience_none(inputs)
	return __en.audience_none(inputs)
});
/**
* | output |
* | --- |
* | "Comments on {network}" |
*
* @param {Audience_On_NetworkInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_on_network = /** @type {((inputs: Audience_On_NetworkInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_On_NetworkInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_on_network(inputs)
	if (locale === "cs") return __cs.audience_on_network(inputs)
	return __en.audience_on_network(inputs)
});
/**
* | output |
* | --- |
* | "Open on {network}" |
*
* @param {Audience_OpenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_open = /** @type {((inputs: Audience_OpenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_OpenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_open(inputs)
	if (locale === "cs") return __cs.audience_open(inputs)
	return __en.audience_open(inputs)
});
/**
* | output |
* | --- |
* | "This post is no longer on {network}." |
*
* @param {Audience_Post_GoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_post_gone = /** @type {((inputs: Audience_Post_GoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Post_GoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_post_gone(inputs)
	if (locale === "cs") return __cs.audience_post_gone(inputs)
	return __en.audience_post_gone(inputs)
});
/**
* | output |
* | --- |
* | "Connect {channel} again so that Kronaut can read its comments." |
*
* @param {Audience_ReconnectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_reconnect = /** @type {((inputs: Audience_ReconnectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_ReconnectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_reconnect(inputs)
	if (locale === "cs") return __cs.audience_reconnect(inputs)
	return __en.audience_reconnect(inputs)
});
/**
* | output |
* | --- |
* | "Remove from Kronaut" |
*
* @param {Audience_RemoveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_remove = /** @type {((inputs?: Audience_RemoveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_RemoveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_remove(inputs)
	if (locale === "cs") return __cs.audience_remove(inputs)
	return __en.audience_remove(inputs)
});
/**
* | output |
* | --- |
* | "Remove" |
*
* @param {Audience_Remove_AskInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_remove_ask = /** @type {((inputs?: Audience_Remove_AskInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Remove_AskInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_remove_ask(inputs)
	if (locale === "cs") return __cs.audience_remove_ask(inputs)
	return __en.audience_remove_ask(inputs)
});
/**
* | output |
* | --- |
* | "Its text and author leave Kronaut for good. The comment stays on {network}." |
*
* @param {Audience_Remove_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_remove_body = /** @type {((inputs: Audience_Remove_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Remove_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_remove_body(inputs)
	if (locale === "cs") return __cs.audience_remove_body(inputs)
	return __en.audience_remove_body(inputs)
});
/**
* | output |
* | --- |
* | "Keep it" |
*
* @param {Audience_Remove_KeepInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_remove_keep = /** @type {((inputs?: Audience_Remove_KeepInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Remove_KeepInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_remove_keep(inputs)
	if (locale === "cs") return __cs.audience_remove_keep(inputs)
	return __en.audience_remove_keep(inputs)
});
/**
* | output |
* | --- |
* | "Remove this comment from Kronaut?" |
*
* @param {Audience_Remove_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_remove_title = /** @type {((inputs?: Audience_Remove_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Remove_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_remove_title(inputs)
	if (locale === "cs") return __cs.audience_remove_title(inputs)
	return __en.audience_remove_title(inputs)
});
/**
* | output |
* | --- |
* | "The comment was removed from Kronaut." |
*
* @param {Audience_RemovedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_removed = /** @type {((inputs?: Audience_RemovedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_RemovedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_removed(inputs)
	if (locale === "cs") return __cs.audience_removed(inputs)
	return __en.audience_removed(inputs)
});
/**
* | output |
* | --- |
* | "Someone" |
*
* @param {Audience_SomeoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_someone = /** @type {((inputs?: Audience_SomeoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_SomeoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_someone(inputs)
	if (locale === "cs") return __cs.audience_someone(inputs)
	return __en.audience_someone(inputs)
});
/**
* | output |
* | --- |
* | "Answered" |
*
* @param {Audience_State_AnsweredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_state_answered = /** @type {((inputs?: Audience_State_AnsweredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_State_AnsweredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_state_answered(inputs)
	if (locale === "cs") return __cs.audience_state_answered(inputs)
	return __en.audience_state_answered(inputs)
});
/**
* | output |
* | --- |
* | "Done" |
*
* @param {Audience_State_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_state_done = /** @type {((inputs?: Audience_State_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_State_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_state_done(inputs)
	if (locale === "cs") return __cs.audience_state_done(inputs)
	return __en.audience_state_done(inputs)
});
/**
* | output |
* | --- |
* | "New" |
*
* @param {Audience_State_NewInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_state_new = /** @type {((inputs?: Audience_State_NewInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_State_NewInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_state_new(inputs)
	if (locale === "cs") return __cs.audience_state_new(inputs)
	return __en.audience_state_new(inputs)
});
/**
* | output |
* | --- |
* | "Its writer changed this comment. Read the new text first." |
*
* @param {Audience_Text_ChangedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_text_changed = /** @type {((inputs?: Audience_Text_ChangedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_Text_ChangedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_text_changed(inputs)
	if (locale === "cs") return __cs.audience_text_changed(inputs)
	return __en.audience_text_changed(inputs)
});
/**
* | output |
* | --- |
* | "Go to channels" |
*
* @param {Audience_To_ChannelsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_to_channels = /** @type {((inputs?: Audience_To_ChannelsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_To_ChannelsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_to_channels(inputs)
	if (locale === "cs") return __cs.audience_to_channels(inputs)
	return __en.audience_to_channels(inputs)
});
/**
* | output |
* | --- |
* | "Written under a comment by" |
*
* @param {Audience_UnderInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_under = /** @type {((inputs?: Audience_UnderInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_UnderInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_under(inputs)
	if (locale === "cs") return __cs.audience_under(inputs)
	return __en.audience_under(inputs)
});
/**
* | output |
* | --- |
* | "Post without text" |
*
* @param {Audience_UntitledInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const audience_untitled = /** @type {((inputs?: Audience_UntitledInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Audience_UntitledInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.audience_untitled(inputs)
	if (locale === "cs") return __cs.audience_untitled(inputs)
	return __en.audience_untitled(inputs)
});
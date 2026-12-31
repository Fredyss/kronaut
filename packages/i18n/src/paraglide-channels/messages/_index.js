import { getLocale, experimentalStaticLocale } from "../runtime.js"

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} Channels_AddInputs */
/** @typedef {{}} Channels_All_NetworksInputs */
/** @typedef {{ time: NonNullable<unknown> }} Channels_Best_Times_WeekdaysInputs */
/** @typedef {{ time: NonNullable<unknown> }} Channels_Best_Times_WeekendInputs */
/** @typedef {{ name: NonNullable<unknown> }} Channels_Brand_OfInputs */
/** @typedef {{}} Channels_Brand_SavedInputs */
/** @typedef {{}} Channels_Chat_Bot_Not_AdminInputs */
/** @typedef {{}} Channels_Chat_HintInputs */
/** @typedef {{}} Channels_Chat_LabelInputs */
/** @typedef {{}} Channels_Chat_No_BotInputs */
/** @typedef {{}} Channels_Chat_Not_A_ChannelInputs */
/** @typedef {{}} Channels_Chat_Not_FoundInputs */
/** @typedef {{}} Channels_Chat_Own_AppsInputs */
/** @typedef {{}} Channels_Chat_PlaceholderInputs */
/** @typedef {{}} Channels_Connect_Bad_UrlInputs */
/** @typedef {{}} Channels_Connect_BodyInputs */
/** @typedef {{ name: NonNullable<unknown> }} Channels_Connect_ButtonInputs */
/** @typedef {{}} Channels_Connect_Check_HandleInputs */
/** @typedef {{}} Channels_Connect_NoneInputs */
/** @typedef {{}} Channels_Connect_Not_Set_UpInputs */
/** @typedef {{}} Channels_Connect_TitleInputs */
/** @typedef {{}} Channels_Connect_UnavailableInputs */
/** @typedef {{}} Channels_ConnectedInputs */
/** @typedef {{ names: NonNullable<unknown> }} Channels_Connected_ListInputs */
/** @typedef {{ name: NonNullable<unknown> }} Channels_Connected_NamedInputs */
/** @typedef {{}} Channels_DisconnectInputs */
/** @typedef {{ name: NonNullable<unknown> }} Channels_Disconnect_BodyInputs */
/** @typedef {{}} Channels_Disconnect_ConfirmInputs */
/** @typedef {{ count: NonNullable<unknown> }} Channels_Disconnect_DataInputs */
/** @typedef {{ name: NonNullable<unknown> }} Channels_DisconnectedInputs */
/** @typedef {{}} Channels_Empty_BodyInputs */
/** @typedef {{}} Channels_Error_App_ConfigInputs */
/** @typedef {{}} Channels_Error_ForbiddenInputs */
/** @typedef {{}} Channels_Error_GenericInputs */
/** @typedef {{}} Channels_Error_No_AccountsInputs */
/** @typedef {{}} Channels_Error_Provider_DeniedInputs */
/** @typedef {{}} Channels_Error_Provider_ErrorInputs */
/** @typedef {{}} Channels_Error_Server_ErrorInputs */
/** @typedef {{}} Channels_Error_Session_MismatchInputs */
/** @typedef {{}} Channels_Error_State_InvalidInputs */
/** @typedef {{ max: NonNullable<unknown> }} Channels_Error_Too_Many_AccountsInputs */
/** @typedef {{ value: NonNullable<unknown> }} Channels_FollowersInputs */
/** @typedef {{ change: NonNullable<unknown> }} Channels_Followers_ChangeInputs */
/** @typedef {{}} Channels_Google_AccessInputs */
/** @typedef {{}} Channels_Google_PrivacyInputs */
/** @typedef {{}} Channels_Groups_EditInputs */
/** @typedef {{ name: NonNullable<unknown> }} Channels_Groups_Edit_OfInputs */
/** @typedef {{ name: NonNullable<unknown> }} Channels_Groups_OfInputs */
/** @typedef {{}} Channels_Handle_LabelInputs */
/** @typedef {{}} Channels_Handle_PlaceholderInputs */
/** @typedef {{}} Channels_Insights_ReconnectInputs */
/** @typedef {{}} Channels_Not_Set_UpInputs */
/** @typedef {{}} Channels_Open_ProfileInputs */
/** @typedef {{}} Channels_Pick_BodyInputs */
/** @typedef {{ count: NonNullable<unknown> }} Channels_Pick_ConfirmInputs */
/** @typedef {{ count: NonNullable<unknown> }} Channels_Pick_ConnectedInputs */
/** @typedef {{}} Channels_Pick_ExpiredInputs */
/** @typedef {{}} Channels_Pick_TitleInputs */
/** @typedef {{}} Channels_QueueInputs */
/** @typedef {{}} Channels_ReadyInputs */
/** @typedef {{}} Channels_ReconnectInputs */
/** @typedef {{}} Channels_Server_InvalidInputs */
/** @typedef {{ name: NonNullable<unknown> }} Channels_Server_LabelInputs */
/** @typedef {{}} Channels_Server_PlaceholderInputs */
/** @typedef {{}} Channels_Server_Rate_LimitedInputs */
/** @typedef {{}} Channels_Server_RejectedInputs */
/** @typedef {{}} Channels_Server_UnreachableInputs */
/** @typedef {{}} Channels_Setup_AskInputs */
/** @typedef {{}} Channels_Setup_Ask_RestInputs */
/** @typedef {{}} Channels_Setup_Check_Own_AppInputs */
/** @typedef {{}} Channels_Setup_DocsInputs */
/** @typedef {{}} Channels_Setup_HereInputs */
/** @typedef {{}} Channels_Setup_Open_GuideInputs */
/** @typedef {{}} Channels_Setup_Own_AppInputs */
/** @typedef {{}} Channels_Shorten_LinksInputs */
/** @typedef {{}} Channels_Shorten_Links_OffInputs */
/** @typedef {{}} Channels_Shorten_Links_OnInputs */
/** @typedef {{}} Channels_SignatureInputs */
/** @typedef {{ name: NonNullable<unknown> }} Channels_Signature_NamedInputs */
/** @typedef {{}} Channels_Signature_NoneInputs */
/** @typedef {{}} Channels_Signature_SavedInputs */
/** @typedef {{}} Channels_SubtitleInputs */
/** @typedef {{}} Channels_TitleInputs */
/** @typedef {{}} Channels_Youtube_TermsInputs */
/** @typedef {{}} Queue_AddInputs */
/** @typedef {{}} Queue_EvergreenInputs */
/** @typedef {{}} Queue_SavedInputs */
/** @typedef {{}} Standing_Row_TitleInputs */
import * as __en from "./en.js"
import * as __sk from "./sk.js"
import * as __cs from "./cs.js"
/**
* | output |
* | --- |
* | "Add channel" |
*
* @param {Channels_AddInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_add = /** @type {((inputs?: Channels_AddInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_AddInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_add(inputs)
	if (locale === "cs") return __cs.channels_add(inputs)
	return __en.channels_add(inputs)
});
/**
* | output |
* | --- |
* | "All networks" |
*
* @param {Channels_All_NetworksInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_all_networks = /** @type {((inputs?: Channels_All_NetworksInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_All_NetworksInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_all_networks(inputs)
	if (locale === "cs") return __cs.channels_all_networks(inputs)
	return __en.channels_all_networks(inputs)
});
/**
* | output |
* | --- |
* | "Weekdays at {time}" |
*
* @param {Channels_Best_Times_WeekdaysInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_best_times_weekdays = /** @type {((inputs: Channels_Best_Times_WeekdaysInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Best_Times_WeekdaysInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_best_times_weekdays(inputs)
	if (locale === "cs") return __cs.channels_best_times_weekdays(inputs)
	return __en.channels_best_times_weekdays(inputs)
});
/**
* | output |
* | --- |
* | "Weekends at {time}" |
*
* @param {Channels_Best_Times_WeekendInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_best_times_weekend = /** @type {((inputs: Channels_Best_Times_WeekendInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Best_Times_WeekendInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_best_times_weekend(inputs)
	if (locale === "cs") return __cs.channels_best_times_weekend(inputs)
	return __en.channels_best_times_weekend(inputs)
});
/**
* | output |
* | --- |
* | "Brand of {name}" |
*
* @param {Channels_Brand_OfInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_brand_of = /** @type {((inputs: Channels_Brand_OfInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Brand_OfInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_brand_of(inputs)
	if (locale === "cs") return __cs.channels_brand_of(inputs)
	return __en.channels_brand_of(inputs)
});
/**
* | output |
* | --- |
* | "Channel moved to another brand" |
*
* @param {Channels_Brand_SavedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_brand_saved = /** @type {((inputs?: Channels_Brand_SavedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Brand_SavedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_brand_saved(inputs)
	if (locale === "cs") return __cs.channels_brand_saved(inputs)
	return __en.channels_brand_saved(inputs)
});
/**
* | output |
* | --- |
* | "Your bot isn't an admin of this channel with the right to post messages. Change that in the channel's settings and try again." |
*
* @param {Channels_Chat_Bot_Not_AdminInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_chat_bot_not_admin = /** @type {((inputs?: Channels_Chat_Bot_Not_AdminInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Chat_Bot_Not_AdminInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_chat_bot_not_admin(inputs)
	if (locale === "cs") return __cs.channels_chat_bot_not_admin(inputs)
	return __en.channels_chat_bot_not_admin(inputs)
});
/**
* | output |
* | --- |
* | "First make your workspace's bot an admin of the channel with the right to post messages." |
*
* @param {Channels_Chat_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_chat_hint = /** @type {((inputs?: Channels_Chat_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Chat_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_chat_hint(inputs)
	if (locale === "cs") return __cs.channels_chat_hint(inputs)
	return __en.channels_chat_hint(inputs)
});
/**
* | output |
* | --- |
* | "Channel username or ID" |
*
* @param {Channels_Chat_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_chat_label = /** @type {((inputs?: Channels_Chat_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Chat_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_chat_label(inputs)
	if (locale === "cs") return __cs.channels_chat_label(inputs)
	return __en.channels_chat_label(inputs)
});
/**
* | output |
* | --- |
* | "Your workspace has no working Telegram bot. An owner or admin can add one in Settings, Own apps." |
*
* @param {Channels_Chat_No_BotInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_chat_no_bot = /** @type {((inputs?: Channels_Chat_No_BotInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Chat_No_BotInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_chat_no_bot(inputs)
	if (locale === "cs") return __cs.channels_chat_no_bot(inputs)
	return __en.channels_chat_no_bot(inputs)
});
/**
* | output |
* | --- |
* | "This is a group or a person. Only channels can be added." |
*
* @param {Channels_Chat_Not_A_ChannelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_chat_not_a_channel = /** @type {((inputs?: Channels_Chat_Not_A_ChannelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Chat_Not_A_ChannelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_chat_not_a_channel(inputs)
	if (locale === "cs") return __cs.channels_chat_not_a_channel(inputs)
	return __en.channels_chat_not_a_channel(inputs)
});
/**
* | output |
* | --- |
* | "Telegram can't find this channel. Check the username, or add your bot to the channel first." |
*
* @param {Channels_Chat_Not_FoundInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_chat_not_found = /** @type {((inputs?: Channels_Chat_Not_FoundInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Chat_Not_FoundInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_chat_not_found(inputs)
	if (locale === "cs") return __cs.channels_chat_not_found(inputs)
	return __en.channels_chat_not_found(inputs)
});
/**
* | output |
* | --- |
* | "Set up the bot" |
*
* @param {Channels_Chat_Own_AppsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_chat_own_apps = /** @type {((inputs?: Channels_Chat_Own_AppsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Chat_Own_AppsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_chat_own_apps(inputs)
	if (locale === "cs") return __cs.channels_chat_own_apps(inputs)
	return __en.channels_chat_own_apps(inputs)
});
/**
* | output |
* | --- |
* | "@yourchannel" |
*
* @param {Channels_Chat_PlaceholderInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_chat_placeholder = /** @type {((inputs?: Channels_Chat_PlaceholderInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Chat_PlaceholderInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_chat_placeholder(inputs)
	if (locale === "cs") return __cs.channels_chat_placeholder(inputs)
	return __en.channels_chat_placeholder(inputs)
});
/**
* | output |
* | --- |
* | "The network returned an unsafe sign-in address, so connecting stopped." |
*
* @param {Channels_Connect_Bad_UrlInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_connect_bad_url = /** @type {((inputs?: Channels_Connect_Bad_UrlInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Connect_Bad_UrlInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_connect_bad_url(inputs)
	if (locale === "cs") return __cs.channels_connect_bad_url(inputs)
	return __en.channels_connect_bad_url(inputs)
});
/**
* | output |
* | --- |
* | "You'll sign in on the network, then come back here." |
*
* @param {Channels_Connect_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_connect_body = /** @type {((inputs?: Channels_Connect_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Connect_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_connect_body(inputs)
	if (locale === "cs") return __cs.channels_connect_body(inputs)
	return __en.channels_connect_body(inputs)
});
/**
* | output |
* | --- |
* | "Connect {name}" |
*
* @param {Channels_Connect_ButtonInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_connect_button = /** @type {((inputs: Channels_Connect_ButtonInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Connect_ButtonInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_connect_button(inputs)
	if (locale === "cs") return __cs.channels_connect_button(inputs)
	return __en.channels_connect_button(inputs)
});
/**
* | output |
* | --- |
* | "The network didn't accept this. Check the handle and try again." |
*
* @param {Channels_Connect_Check_HandleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_connect_check_handle = /** @type {((inputs?: Channels_Connect_Check_HandleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Connect_Check_HandleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_connect_check_handle(inputs)
	if (locale === "cs") return __cs.channels_connect_check_handle(inputs)
	return __en.channels_connect_check_handle(inputs)
});
/**
* | output |
* | --- |
* | "No networks are set up on this server yet." |
*
* @param {Channels_Connect_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_connect_none = /** @type {((inputs?: Channels_Connect_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Connect_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_connect_none(inputs)
	if (locale === "cs") return __cs.channels_connect_none(inputs)
	return __en.channels_connect_none(inputs)
});
/**
* | output |
* | --- |
* | "This network isn't set up on this server." |
*
* @param {Channels_Connect_Not_Set_UpInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_connect_not_set_up = /** @type {((inputs?: Channels_Connect_Not_Set_UpInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Connect_Not_Set_UpInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_connect_not_set_up(inputs)
	if (locale === "cs") return __cs.channels_connect_not_set_up(inputs)
	return __en.channels_connect_not_set_up(inputs)
});
/**
* | output |
* | --- |
* | "Connect a channel" |
*
* @param {Channels_Connect_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_connect_title = /** @type {((inputs?: Channels_Connect_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Connect_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_connect_title(inputs)
	if (locale === "cs") return __cs.channels_connect_title(inputs)
	return __en.channels_connect_title(inputs)
});
/**
* | output |
* | --- |
* | "The network can't be reached right now. Try again later." |
*
* @param {Channels_Connect_UnavailableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_connect_unavailable = /** @type {((inputs?: Channels_Connect_UnavailableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Connect_UnavailableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_connect_unavailable(inputs)
	if (locale === "cs") return __cs.channels_connect_unavailable(inputs)
	return __en.channels_connect_unavailable(inputs)
});
/**
* | output |
* | --- |
* | "The channel is connected." |
*
* @param {Channels_ConnectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_connected = /** @type {((inputs?: Channels_ConnectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_ConnectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_connected(inputs)
	if (locale === "cs") return __cs.channels_connected(inputs)
	return __en.channels_connected(inputs)
});
/**
* | output |
* | --- |
* | "Connected: {names}." |
*
* @param {Channels_Connected_ListInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_connected_list = /** @type {((inputs: Channels_Connected_ListInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Connected_ListInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_connected_list(inputs)
	if (locale === "cs") return __cs.channels_connected_list(inputs)
	return __en.channels_connected_list(inputs)
});
/**
* | output |
* | --- |
* | "{name} is connected." |
*
* @param {Channels_Connected_NamedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_connected_named = /** @type {((inputs: Channels_Connected_NamedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Connected_NamedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_connected_named(inputs)
	if (locale === "cs") return __cs.channels_connected_named(inputs)
	return __en.channels_connected_named(inputs)
});
/**
* | output |
* | --- |
* | "Disconnect" |
*
* @param {Channels_DisconnectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_disconnect = /** @type {((inputs?: Channels_DisconnectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_DisconnectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_disconnect(inputs)
	if (locale === "cs") return __cs.channels_disconnect(inputs)
	return __en.channels_disconnect(inputs)
});
/**
* | output |
* | --- |
* | "Disconnect {name}? Scheduled posts to it won't be published. You can connect it again later." |
*
* @param {Channels_Disconnect_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_disconnect_body = /** @type {((inputs: Channels_Disconnect_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Disconnect_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_disconnect_body(inputs)
	if (locale === "cs") return __cs.channels_disconnect_body(inputs)
	return __en.channels_disconnect_body(inputs)
});
/**
* | output |
* | --- |
* | "Disconnect channel" |
*
* @param {Channels_Disconnect_ConfirmInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_disconnect_confirm = /** @type {((inputs?: Channels_Disconnect_ConfirmInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Disconnect_ConfirmInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_disconnect_confirm(inputs)
	if (locale === "cs") return __cs.channels_disconnect_confirm(inputs)
	return __en.channels_disconnect_confirm(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "Kronaut deletes this channel's name and stats within {count} day after you disconnect it." |
* | * | "Kronaut deletes this channel's name and stats within {count} days after you disconnect it." |
*
* @param {Channels_Disconnect_DataInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_disconnect_data = /** @type {((inputs: Channels_Disconnect_DataInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Disconnect_DataInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_disconnect_data(inputs)
	if (locale === "cs") return __cs.channels_disconnect_data(inputs)
	return __en.channels_disconnect_data(inputs)
});
/**
* | output |
* | --- |
* | "{name} disconnected." |
*
* @param {Channels_DisconnectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_disconnected = /** @type {((inputs: Channels_DisconnectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_DisconnectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_disconnected(inputs)
	if (locale === "cs") return __cs.channels_disconnected(inputs)
	return __en.channels_disconnected(inputs)
});
/**
* | output |
* | --- |
* | "Add a channel to start publishing." |
*
* @param {Channels_Empty_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_empty_body = /** @type {((inputs?: Channels_Empty_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Empty_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_empty_body(inputs)
	if (locale === "cs") return __cs.channels_empty_body(inputs)
	return __en.channels_empty_body(inputs)
});
/**
* | output |
* | --- |
* | "This network's app isn't set up correctly. Check it under Settings, in Networks or Own apps, or ask the person who runs this server." |
*
* @param {Channels_Error_App_ConfigInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_error_app_config = /** @type {((inputs?: Channels_Error_App_ConfigInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Error_App_ConfigInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_error_app_config(inputs)
	if (locale === "cs") return __cs.channels_error_app_config(inputs)
	return __en.channels_error_app_config(inputs)
});
/**
* | output |
* | --- |
* | "You can't connect channels in this workspace." |
*
* @param {Channels_Error_ForbiddenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_error_forbidden = /** @type {((inputs?: Channels_Error_ForbiddenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Error_ForbiddenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_error_forbidden(inputs)
	if (locale === "cs") return __cs.channels_error_forbidden(inputs)
	return __en.channels_error_forbidden(inputs)
});
/**
* | output |
* | --- |
* | "Connecting the channel didn't work. Try again." |
*
* @param {Channels_Error_GenericInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_error_generic = /** @type {((inputs?: Channels_Error_GenericInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Error_GenericInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_error_generic(inputs)
	if (locale === "cs") return __cs.channels_error_generic(inputs)
	return __en.channels_error_generic(inputs)
});
/**
* | output |
* | --- |
* | "No account was shared. Connect again and select at least one Page you can post to." |
*
* @param {Channels_Error_No_AccountsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_error_no_accounts = /** @type {((inputs?: Channels_Error_No_AccountsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Error_No_AccountsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_error_no_accounts(inputs)
	if (locale === "cs") return __cs.channels_error_no_accounts(inputs)
	return __en.channels_error_no_accounts(inputs)
});
/**
* | output |
* | --- |
* | "The connection was cancelled on the network." |
*
* @param {Channels_Error_Provider_DeniedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_error_provider_denied = /** @type {((inputs?: Channels_Error_Provider_DeniedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Error_Provider_DeniedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_error_provider_denied(inputs)
	if (locale === "cs") return __cs.channels_error_provider_denied(inputs)
	return __en.channels_error_provider_denied(inputs)
});
/**
* | output |
* | --- |
* | "The network didn't finish the connection. Try again." |
*
* @param {Channels_Error_Provider_ErrorInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_error_provider_error = /** @type {((inputs?: Channels_Error_Provider_ErrorInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Error_Provider_ErrorInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_error_provider_error(inputs)
	if (locale === "cs") return __cs.channels_error_provider_error(inputs)
	return __en.channels_error_provider_error(inputs)
});
/**
* | output |
* | --- |
* | "The channel couldn't be saved. Try again." |
*
* @param {Channels_Error_Server_ErrorInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_error_server_error = /** @type {((inputs?: Channels_Error_Server_ErrorInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Error_Server_ErrorInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_error_server_error(inputs)
	if (locale === "cs") return __cs.channels_error_server_error(inputs)
	return __en.channels_error_server_error(inputs)
});
/**
* | output |
* | --- |
* | "The connection finished under a different sign-in. Start again." |
*
* @param {Channels_Error_Session_MismatchInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_error_session_mismatch = /** @type {((inputs?: Channels_Error_Session_MismatchInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Error_Session_MismatchInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_error_session_mismatch(inputs)
	if (locale === "cs") return __cs.channels_error_session_mismatch(inputs)
	return __en.channels_error_session_mismatch(inputs)
});
/**
* | output |
* | --- |
* | "The connection link expired or was already used. Start again." |
*
* @param {Channels_Error_State_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_error_state_invalid = /** @type {((inputs?: Channels_Error_State_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Error_State_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_error_state_invalid(inputs)
	if (locale === "cs") return __cs.channels_error_state_invalid(inputs)
	return __en.channels_error_state_invalid(inputs)
});
/**
* | maxPlural | output |
* | --- | --- |
* | "one" | "Too many accounts were shared. Connect again and select at most {max} account." |
* | * | "Too many accounts were shared. Connect again and select at most {max} accounts." |
*
* @param {Channels_Error_Too_Many_AccountsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_error_too_many_accounts = /** @type {((inputs: Channels_Error_Too_Many_AccountsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Error_Too_Many_AccountsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_error_too_many_accounts(inputs)
	if (locale === "cs") return __cs.channels_error_too_many_accounts(inputs)
	return __en.channels_error_too_many_accounts(inputs)
});
/**
* | output |
* | --- |
* | "Followers: {value}" |
*
* @param {Channels_FollowersInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_followers = /** @type {((inputs: Channels_FollowersInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_FollowersInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_followers(inputs)
	if (locale === "cs") return __cs.channels_followers(inputs)
	return __en.channels_followers(inputs)
});
/**
* | output |
* | --- |
* | "{change} in 30 days" |
*
* @param {Channels_Followers_ChangeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_followers_change = /** @type {((inputs: Channels_Followers_ChangeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Followers_ChangeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_followers_change(inputs)
	if (locale === "cs") return __cs.channels_followers_change(inputs)
	return __en.channels_followers_change(inputs)
});
/**
* | output |
* | --- |
* | "Manage access at Google" |
*
* @param {Channels_Google_AccessInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_google_access = /** @type {((inputs?: Channels_Google_AccessInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Google_AccessInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_google_access(inputs)
	if (locale === "cs") return __cs.channels_google_access(inputs)
	return __en.channels_google_access(inputs)
});
/**
* | output |
* | --- |
* | "Google Privacy Policy" |
*
* @param {Channels_Google_PrivacyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_google_privacy = /** @type {((inputs?: Channels_Google_PrivacyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Google_PrivacyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_google_privacy(inputs)
	if (locale === "cs") return __cs.channels_google_privacy(inputs)
	return __en.channels_google_privacy(inputs)
});
/**
* | output |
* | --- |
* | "Groups" |
*
* @param {Channels_Groups_EditInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_groups_edit = /** @type {((inputs?: Channels_Groups_EditInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Groups_EditInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_groups_edit(inputs)
	if (locale === "cs") return __cs.channels_groups_edit(inputs)
	return __en.channels_groups_edit(inputs)
});
/**
* | output |
* | --- |
* | "Change the groups of {name}" |
*
* @param {Channels_Groups_Edit_OfInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_groups_edit_of = /** @type {((inputs: Channels_Groups_Edit_OfInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Groups_Edit_OfInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_groups_edit_of(inputs)
	if (locale === "cs") return __cs.channels_groups_edit_of(inputs)
	return __en.channels_groups_edit_of(inputs)
});
/**
* | output |
* | --- |
* | "Groups of {name}" |
*
* @param {Channels_Groups_OfInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_groups_of = /** @type {((inputs: Channels_Groups_OfInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Groups_OfInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_groups_of(inputs)
	if (locale === "cs") return __cs.channels_groups_of(inputs)
	return __en.channels_groups_of(inputs)
});
/**
* | output |
* | --- |
* | "Your handle (optional)" |
*
* @param {Channels_Handle_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_handle_label = /** @type {((inputs?: Channels_Handle_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Handle_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_handle_label(inputs)
	if (locale === "cs") return __cs.channels_handle_label(inputs)
	return __en.channels_handle_label(inputs)
});
/**
* | output |
* | --- |
* | "yourname.bsky.social" |
*
* @param {Channels_Handle_PlaceholderInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_handle_placeholder = /** @type {((inputs?: Channels_Handle_PlaceholderInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Handle_PlaceholderInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_handle_placeholder(inputs)
	if (locale === "cs") return __cs.channels_handle_placeholder(inputs)
	return __en.channels_handle_placeholder(inputs)
});
/**
* | output |
* | --- |
* | "Reconnect to add insights" |
*
* @param {Channels_Insights_ReconnectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_insights_reconnect = /** @type {((inputs?: Channels_Insights_ReconnectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Insights_ReconnectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_insights_reconnect(inputs)
	if (locale === "cs") return __cs.channels_insights_reconnect(inputs)
	return __en.channels_insights_reconnect(inputs)
});
/**
* | output |
* | --- |
* | "Not set up yet" |
*
* @param {Channels_Not_Set_UpInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_not_set_up = /** @type {((inputs?: Channels_Not_Set_UpInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Not_Set_UpInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_not_set_up(inputs)
	if (locale === "cs") return __cs.channels_not_set_up(inputs)
	return __en.channels_not_set_up(inputs)
});
/**
* | output |
* | --- |
* | "Open profile" |
*
* @param {Channels_Open_ProfileInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_open_profile = /** @type {((inputs?: Channels_Open_ProfileInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Open_ProfileInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_open_profile(inputs)
	if (locale === "cs") return __cs.channels_open_profile(inputs)
	return __en.channels_open_profile(inputs)
});
/**
* | output |
* | --- |
* | "Pick the channels Kronaut should post to. You can connect more later." |
*
* @param {Channels_Pick_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_pick_body = /** @type {((inputs?: Channels_Pick_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Pick_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_pick_body(inputs)
	if (locale === "cs") return __cs.channels_pick_body(inputs)
	return __en.channels_pick_body(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "Connect {count} channel" |
* | * | "Connect {count} channels" |
*
* @param {Channels_Pick_ConfirmInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_pick_confirm = /** @type {((inputs: Channels_Pick_ConfirmInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Pick_ConfirmInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_pick_confirm(inputs)
	if (locale === "cs") return __cs.channels_pick_confirm(inputs)
	return __en.channels_pick_confirm(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} channel is connected." |
* | * | "{count} channels are connected." |
*
* @param {Channels_Pick_ConnectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_pick_connected = /** @type {((inputs: Channels_Pick_ConnectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Pick_ConnectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_pick_connected(inputs)
	if (locale === "cs") return __cs.channels_pick_connected(inputs)
	return __en.channels_pick_connected(inputs)
});
/**
* | output |
* | --- |
* | "This selection expired. Connect again to choose channels." |
*
* @param {Channels_Pick_ExpiredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_pick_expired = /** @type {((inputs?: Channels_Pick_ExpiredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Pick_ExpiredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_pick_expired(inputs)
	if (locale === "cs") return __cs.channels_pick_expired(inputs)
	return __en.channels_pick_expired(inputs)
});
/**
* | output |
* | --- |
* | "Choose channels to connect" |
*
* @param {Channels_Pick_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_pick_title = /** @type {((inputs?: Channels_Pick_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Pick_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_pick_title(inputs)
	if (locale === "cs") return __cs.channels_pick_title(inputs)
	return __en.channels_pick_title(inputs)
});
/**
* | output |
* | --- |
* | "Queue" |
*
* @param {Channels_QueueInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_queue = /** @type {((inputs?: Channels_QueueInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_QueueInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_queue(inputs)
	if (locale === "cs") return __cs.channels_queue(inputs)
	return __en.channels_queue(inputs)
});
/**
* | output |
* | --- |
* | "Ready to connect" |
*
* @param {Channels_ReadyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_ready = /** @type {((inputs?: Channels_ReadyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_ReadyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_ready(inputs)
	if (locale === "cs") return __cs.channels_ready(inputs)
	return __en.channels_ready(inputs)
});
/**
* | output |
* | --- |
* | "Reconnect" |
*
* @param {Channels_ReconnectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_reconnect = /** @type {((inputs?: Channels_ReconnectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_ReconnectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_reconnect(inputs)
	if (locale === "cs") return __cs.channels_reconnect(inputs)
	return __en.channels_reconnect(inputs)
});
/**
* | output |
* | --- |
* | "Enter a server name like mastodon.social." |
*
* @param {Channels_Server_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_server_invalid = /** @type {((inputs?: Channels_Server_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Server_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_server_invalid(inputs)
	if (locale === "cs") return __cs.channels_server_invalid(inputs)
	return __en.channels_server_invalid(inputs)
});
/**
* | output |
* | --- |
* | "Your {name} server" |
*
* @param {Channels_Server_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_server_label = /** @type {((inputs: Channels_Server_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Server_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_server_label(inputs)
	if (locale === "cs") return __cs.channels_server_label(inputs)
	return __en.channels_server_label(inputs)
});
/**
* | output |
* | --- |
* | "mastodon.social" |
*
* @param {Channels_Server_PlaceholderInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_server_placeholder = /** @type {((inputs?: Channels_Server_PlaceholderInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Server_PlaceholderInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_server_placeholder(inputs)
	if (locale === "cs") return __cs.channels_server_placeholder(inputs)
	return __en.channels_server_placeholder(inputs)
});
/**
* | output |
* | --- |
* | "Too many servers were set up recently. Try again in an hour." |
*
* @param {Channels_Server_Rate_LimitedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_server_rate_limited = /** @type {((inputs?: Channels_Server_Rate_LimitedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Server_Rate_LimitedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_server_rate_limited(inputs)
	if (locale === "cs") return __cs.channels_server_rate_limited(inputs)
	return __en.channels_server_rate_limited(inputs)
});
/**
* | output |
* | --- |
* | "That server didn't accept Kronaut. Check the name or try another server." |
*
* @param {Channels_Server_RejectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_server_rejected = /** @type {((inputs?: Channels_Server_RejectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Server_RejectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_server_rejected(inputs)
	if (locale === "cs") return __cs.channels_server_rejected(inputs)
	return __en.channels_server_rejected(inputs)
});
/**
* | output |
* | --- |
* | "That server couldn't be reached. Try again later." |
*
* @param {Channels_Server_UnreachableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_server_unreachable = /** @type {((inputs?: Channels_Server_UnreachableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Server_UnreachableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_server_unreachable(inputs)
	if (locale === "cs") return __cs.channels_server_unreachable(inputs)
	return __en.channels_server_unreachable(inputs)
});
/**
* | output |
* | --- |
* | "Ask the person who runs this server to set up the network you need." |
*
* @param {Channels_Setup_AskInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_setup_ask = /** @type {((inputs?: Channels_Setup_AskInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Setup_AskInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_setup_ask(inputs)
	if (locale === "cs") return __cs.channels_setup_ask(inputs)
	return __en.channels_setup_ask(inputs)
});
/**
* | output |
* | --- |
* | "You can set up the networks with a link yourself. For the others, ask the person who runs this server." |
*
* @param {Channels_Setup_Ask_RestInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_setup_ask_rest = /** @type {((inputs?: Channels_Setup_Ask_RestInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Setup_Ask_RestInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_setup_ask_rest(inputs)
	if (locale === "cs") return __cs.channels_setup_ask_rest(inputs)
	return __en.channels_setup_ask_rest(inputs)
});
/**
* | output |
* | --- |
* | "Fix your own app" |
*
* @param {Channels_Setup_Check_Own_AppInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_setup_check_own_app = /** @type {((inputs?: Channels_Setup_Check_Own_AppInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Setup_Check_Own_AppInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_setup_check_own_app(inputs)
	if (locale === "cs") return __cs.channels_setup_check_own_app(inputs)
	return __en.channels_setup_check_own_app(inputs)
});
/**
* | output |
* | --- |
* | "Most networks need an app on this server first. If you run the server, follow the guide. If not, ask the person who does." |
*
* @param {Channels_Setup_DocsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_setup_docs = /** @type {((inputs?: Channels_Setup_DocsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Setup_DocsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_setup_docs(inputs)
	if (locale === "cs") return __cs.channels_setup_docs(inputs)
	return __en.channels_setup_docs(inputs)
});
/**
* | output |
* | --- |
* | "Most networks need an app on this server first. Select a network to see the steps." |
*
* @param {Channels_Setup_HereInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_setup_here = /** @type {((inputs?: Channels_Setup_HereInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Setup_HereInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_setup_here(inputs)
	if (locale === "cs") return __cs.channels_setup_here(inputs)
	return __en.channels_setup_here(inputs)
});
/**
* | output |
* | --- |
* | "Setup guide" |
*
* @param {Channels_Setup_Open_GuideInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_setup_open_guide = /** @type {((inputs?: Channels_Setup_Open_GuideInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Setup_Open_GuideInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_setup_open_guide(inputs)
	if (locale === "cs") return __cs.channels_setup_open_guide(inputs)
	return __en.channels_setup_open_guide(inputs)
});
/**
* | output |
* | --- |
* | "Add your own app" |
*
* @param {Channels_Setup_Own_AppInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_setup_own_app = /** @type {((inputs?: Channels_Setup_Own_AppInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Setup_Own_AppInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_setup_own_app(inputs)
	if (locale === "cs") return __cs.channels_setup_own_app(inputs)
	return __en.channels_setup_own_app(inputs)
});
/**
* | output |
* | --- |
* | "Shorten links" |
*
* @param {Channels_Shorten_LinksInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_shorten_links = /** @type {((inputs?: Channels_Shorten_LinksInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Shorten_LinksInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_shorten_links(inputs)
	if (locale === "cs") return __cs.channels_shorten_links(inputs)
	return __en.channels_shorten_links(inputs)
});
/**
* | output |
* | --- |
* | "Links on this channel won't be shortened" |
*
* @param {Channels_Shorten_Links_OffInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_shorten_links_off = /** @type {((inputs?: Channels_Shorten_Links_OffInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Shorten_Links_OffInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_shorten_links_off(inputs)
	if (locale === "cs") return __cs.channels_shorten_links_off(inputs)
	return __en.channels_shorten_links_off(inputs)
});
/**
* | output |
* | --- |
* | "Links on this channel will be shortened" |
*
* @param {Channels_Shorten_Links_OnInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_shorten_links_on = /** @type {((inputs?: Channels_Shorten_Links_OnInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Shorten_Links_OnInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_shorten_links_on(inputs)
	if (locale === "cs") return __cs.channels_shorten_links_on(inputs)
	return __en.channels_shorten_links_on(inputs)
});
/**
* | output |
* | --- |
* | "Signature" |
*
* @param {Channels_SignatureInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_signature = /** @type {((inputs?: Channels_SignatureInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_SignatureInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_signature(inputs)
	if (locale === "cs") return __cs.channels_signature(inputs)
	return __en.channels_signature(inputs)
});
/**
* | output |
* | --- |
* | "Signature: {name}" |
*
* @param {Channels_Signature_NamedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_signature_named = /** @type {((inputs: Channels_Signature_NamedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Signature_NamedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_signature_named(inputs)
	if (locale === "cs") return __cs.channels_signature_named(inputs)
	return __en.channels_signature_named(inputs)
});
/**
* | output |
* | --- |
* | "None" |
*
* @param {Channels_Signature_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_signature_none = /** @type {((inputs?: Channels_Signature_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Signature_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_signature_none(inputs)
	if (locale === "cs") return __cs.channels_signature_none(inputs)
	return __en.channels_signature_none(inputs)
});
/**
* | output |
* | --- |
* | "Signature saved" |
*
* @param {Channels_Signature_SavedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_signature_saved = /** @type {((inputs?: Channels_Signature_SavedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Signature_SavedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_signature_saved(inputs)
	if (locale === "cs") return __cs.channels_signature_saved(inputs)
	return __en.channels_signature_saved(inputs)
});
/**
* | output |
* | --- |
* | "The social accounts this workspace publishes to." |
*
* @param {Channels_SubtitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_subtitle = /** @type {((inputs?: Channels_SubtitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_SubtitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_subtitle(inputs)
	if (locale === "cs") return __cs.channels_subtitle(inputs)
	return __en.channels_subtitle(inputs)
});
/**
* | output |
* | --- |
* | "Channels" |
*
* @param {Channels_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_title = /** @type {((inputs?: Channels_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_title(inputs)
	if (locale === "cs") return __cs.channels_title(inputs)
	return __en.channels_title(inputs)
});
/**
* | output |
* | --- |
* | "YouTube Terms of Service" |
*
* @param {Channels_Youtube_TermsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channels_youtube_terms = /** @type {((inputs?: Channels_Youtube_TermsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channels_Youtube_TermsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channels_youtube_terms(inputs)
	if (locale === "cs") return __cs.channels_youtube_terms(inputs)
	return __en.channels_youtube_terms(inputs)
});
/**
* | output |
* | --- |
* | "Add time" |
*
* @param {Queue_AddInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const queue_add = /** @type {((inputs?: Queue_AddInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Queue_AddInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.queue_add(inputs)
	if (locale === "cs") return __cs.queue_add(inputs)
	return __en.queue_add(inputs)
});
/**
* | output |
* | --- |
* | "Free slots are filled from evergreen posts 24 h ahead." |
*
* @param {Queue_EvergreenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const queue_evergreen = /** @type {((inputs?: Queue_EvergreenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Queue_EvergreenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.queue_evergreen(inputs)
	if (locale === "cs") return __cs.queue_evergreen(inputs)
	return __en.queue_evergreen(inputs)
});
/**
* | output |
* | --- |
* | "Queue saved." |
*
* @param {Queue_SavedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const queue_saved = /** @type {((inputs?: Queue_SavedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Queue_SavedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.queue_saved(inputs)
	if (locale === "cs") return __cs.queue_saved(inputs)
	return __en.queue_saved(inputs)
});
/**
* | output |
* | --- |
* | "API key standing approval" |
*
* @param {Standing_Row_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const standing_row_title = /** @type {((inputs?: Standing_Row_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Standing_Row_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.standing_row_title(inputs)
	if (locale === "cs") return __cs.standing_row_title(inputs)
	return __en.standing_row_title(inputs)
});
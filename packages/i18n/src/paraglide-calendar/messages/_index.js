import { getLocale, experimentalStaticLocale } from "../runtime.js"

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} Calendar_Add_ChannelInputs */
/** @typedef {{}} Calendar_Approved_UnscheduledInputs */
/** @typedef {{ channel: NonNullable<unknown>, network: NonNullable<unknown> }} Calendar_Channel_NetworkInputs */
/** @typedef {{ channel: NonNullable<unknown>, state: NonNullable<unknown> }} Calendar_Channel_StateInputs */
/** @typedef {{ time: NonNullable<unknown>, channel: NonNullable<unknown>, state: NonNullable<unknown>, text: NonNullable<unknown> }} Calendar_Chip_LabelInputs */
/** @typedef {{ time: NonNullable<unknown>, channels: NonNullable<unknown>, text: NonNullable<unknown> }} Calendar_Chip_Label_MixedInputs */
/** @typedef {{ label: NonNullable<unknown>, note: NonNullable<unknown> }} Calendar_Chip_NoteInputs */
/** @typedef {{ label: NonNullable<unknown>, tags: NonNullable<unknown> }} Calendar_Chip_TagsInputs */
/** @typedef {{}} Calendar_CloseInputs */
/** @typedef {{ channels: NonNullable<unknown> }} Calendar_Close_ToInputs */
/** @typedef {{ when: NonNullable<unknown> }} Calendar_Copy_BodyInputs */
/** @typedef {{}} Calendar_Copy_CancelInputs */
/** @typedef {{}} Calendar_Copy_HintInputs */
/** @typedef {{}} Calendar_Copy_TitleInputs */
/** @typedef {{}} Calendar_Cover_Not_SetInputs */
/** @typedef {{}} Calendar_Cover_UnclearInputs */
/** @typedef {{}} Calendar_Create_PostInputs */
/** @typedef {{}} Calendar_CustomizedInputs */
/** @typedef {{ channels: NonNullable<unknown> }} Calendar_Customized_ForInputs */
/** @typedef {{}} Calendar_Day_EmptyInputs */
/** @typedef {{ when: NonNullable<unknown> }} Calendar_Draft_UpdatedInputs */
/** @typedef {{}} Calendar_DraftsInputs */
/** @typedef {{}} Calendar_Drafts_EmptyInputs */
/** @typedef {{}} Calendar_Entry_OpenInputs */
/** @typedef {{ text: NonNullable<unknown> }} Calendar_Entry_OptionsInputs */
/** @typedef {{}} Calendar_Entry_PreviewInputs */
/** @typedef {{}} Calendar_Import_ChannelsInputs */
/** @typedef {{}} Calendar_Import_Channels_HintInputs */
/** @typedef {{}} Calendar_Import_CheckingInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Calendar_Import_Error_ChannelInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Calendar_Import_Error_Channel_MediaInputs */
/** @typedef {{}} Calendar_Import_Error_ChannelsInputs */
/** @typedef {{ name: NonNullable<unknown> }} Calendar_Import_Error_ColumnInputs */
/** @typedef {{ name: NonNullable<unknown> }} Calendar_Import_Error_Column_TwiceInputs */
/** @typedef {{}} Calendar_Import_Error_DateInputs */
/** @typedef {{}} Calendar_Import_Error_Date_HalfInputs */
/** @typedef {{}} Calendar_Import_Error_EmptyInputs */
/** @typedef {{}} Calendar_Import_Error_EncodingInputs */
/** @typedef {{}} Calendar_Import_Error_FieldsInputs */
/** @typedef {{ handle: NonNullable<unknown> }} Calendar_Import_Error_HandleInputs */
/** @typedef {{ handle: NonNullable<unknown> }} Calendar_Import_Error_Handle_TwiceInputs */
/** @typedef {{ channel: NonNullable<unknown>, status: NonNullable<unknown> }} Calendar_Import_Error_InactiveInputs */
/** @typedef {{ host: NonNullable<unknown> }} Calendar_Import_Error_Media_FailedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_Import_Error_Media_File_Too_ManyInputs */
/** @typedef {{}} Calendar_Import_Error_Media_LinkInputs */
/** @typedef {{}} Calendar_Import_Error_Media_MixInputs */
/** @typedef {{}} Calendar_Import_Error_Media_Rate_LimitedInputs */
/** @typedef {{ host: NonNullable<unknown> }} Calendar_Import_Error_Media_RejectedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_Import_Error_Media_Too_ManyInputs */
/** @typedef {{}} Calendar_Import_Error_QuoteInputs */
/** @typedef {{}} Calendar_Import_Error_ReadInputs */
/** @typedef {{}} Calendar_Import_Error_TextInputs */
/** @typedef {{}} Calendar_Import_Error_Text_ColumnInputs */
/** @typedef {{}} Calendar_Import_Error_Too_LargeInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_Import_Error_Too_ManyInputs */
/** @typedef {{}} Calendar_Import_ExampleInputs */
/** @typedef {{}} Calendar_Import_Example_FirstInputs */
/** @typedef {{}} Calendar_Import_Example_MediaInputs */
/** @typedef {{}} Calendar_Import_Example_QueueInputs */
/** @typedef {{}} Calendar_Import_Fetch_StopInputs */
/** @typedef {{}} Calendar_Import_Fetch_StoppedInputs */
/** @typedef {{ current: NonNullable<unknown>, total: NonNullable<unknown> }} Calendar_Import_FetchingInputs */
/** @typedef {{}} Calendar_Import_FileInputs */
/** @typedef {{}} Calendar_Import_ImportingInputs */
/** @typedef {{}} Calendar_Import_IntroInputs */
/** @typedef {{ channel: NonNullable<unknown>, problem: NonNullable<unknown> }} Calendar_Import_Issue_ChannelInputs */
/** @typedef {{}} Calendar_Import_Issue_Not_FoundInputs */
/** @typedef {{}} Calendar_Import_Issue_Out_Of_ScopeInputs */
/** @typedef {{}} Calendar_Import_Issue_Scope_MissingInputs */
/** @typedef {{ line: NonNullable<unknown>, problem: NonNullable<unknown> }} Calendar_Import_LineInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_Import_Media_HintInputs */
/** @typedef {{}} Calendar_Import_No_ChannelsInputs */
/** @typedef {{}} Calendar_Import_OpenInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_Import_ProblemsInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_Import_ReadyInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_Import_RequestedInputs */
/** @typedef {{}} Calendar_Import_Requested_QueueInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_Import_ScheduledInputs */
/** @typedef {{}} Calendar_Import_SubmitInputs */
/** @typedef {{}} Calendar_Import_TitleInputs */
/** @typedef {{}} Calendar_Load_FailedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_MoreInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_More_ChannelsInputs */
/** @typedef {{}} Calendar_Move_ApprovalInputs */
/** @typedef {{}} Calendar_Move_ChangedInputs */
/** @typedef {{}} Calendar_Move_DuplicateInputs */
/** @typedef {{}} Calendar_Move_FailedInputs */
/** @typedef {{}} Calendar_Move_HintInputs */
/** @typedef {{}} Calendar_Move_In_PastInputs */
/** @typedef {{}} Calendar_Move_ReapprovalInputs */
/** @typedef {{}} Calendar_Move_UnavailableInputs */
/** @typedef {{ when: NonNullable<unknown> }} Calendar_MovedInputs */
/** @typedef {{}} Calendar_Moved_StandingInputs */
/** @typedef {{}} Calendar_NavigationInputs */
/** @typedef {{ when: NonNullable<unknown> }} Calendar_New_Post_AtInputs */
/** @typedef {{}} Calendar_Next_DayInputs */
/** @typedef {{}} Calendar_Next_MonthInputs */
/** @typedef {{}} Calendar_Next_WeekInputs */
/** @typedef {{ when: NonNullable<unknown>, tz: NonNullable<unknown> }} Calendar_Own_TimeInputs */
/** @typedef {{}} Calendar_Previous_DayInputs */
/** @typedef {{}} Calendar_Previous_MonthInputs */
/** @typedef {{}} Calendar_Previous_WeekInputs */
/** @typedef {{}} Calendar_Select_ClearInputs */
/** @typedef {{ max: NonNullable<unknown> }} Calendar_Select_MaxInputs */
/** @typedef {{ text: NonNullable<unknown> }} Calendar_Select_PostInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_SelectedInputs */
/** @typedef {{}} Calendar_Share_ActionInputs */
/** @typedef {{}} Calendar_Share_CancelInputs */
/** @typedef {{}} Calendar_Share_CommentInputs */
/** @typedef {{}} Calendar_Share_CopiedInputs */
/** @typedef {{}} Calendar_Share_CopyInputs */
/** @typedef {{}} Calendar_Share_Copy_FailedInputs */
/** @typedef {{}} Calendar_Share_DecideInputs */
/** @typedef {{}} Calendar_Share_Decide_HintInputs */
/** @typedef {{}} Calendar_Share_Decide_OffInputs */
/** @typedef {{}} Calendar_Share_Decide_SomeInputs */
/** @typedef {{}} Calendar_Share_DoneInputs */
/** @typedef {{}} Calendar_Share_EmailInputs */
/** @typedef {{}} Calendar_Share_Email_HintInputs */
/** @typedef {{}} Calendar_Share_Email_InvalidInputs */
/** @typedef {{}} Calendar_Share_Email_MissingInputs */
/** @typedef {{}} Calendar_Share_ExpiryInputs */
/** @typedef {{}} Calendar_Share_Expiry_HintInputs */
/** @typedef {{}} Calendar_Share_Expiry_RangeInputs */
/** @typedef {{}} Calendar_Share_ForbiddenInputs */
/** @typedef {{}} Calendar_Share_Forbidden_DecideInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_Share_IntroInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_Share_Intro_ViewInputs */
/** @typedef {{ email: NonNullable<unknown> }} Calendar_Share_InvitedInputs */
/** @typedef {{}} Calendar_Share_Is_MemberInputs */
/** @typedef {{}} Calendar_Share_LanguageInputs */
/** @typedef {{}} Calendar_Share_Mail_UnavailableInputs */
/** @typedef {{}} Calendar_Share_NameInputs */
/** @typedef {{}} Calendar_Share_No_DestinationsInputs */
/** @typedef {{}} Calendar_Share_Not_FoundInputs */
/** @typedef {{ email: NonNullable<unknown> }} Calendar_Share_Not_InvitedInputs */
/** @typedef {{}} Calendar_Share_OnceInputs */
/** @typedef {{}} Calendar_Share_PasswordInputs */
/** @typedef {{}} Calendar_Share_Ready_TitleInputs */
/** @typedef {{}} Calendar_Share_SubmitInputs */
/** @typedef {{}} Calendar_Sidebar_CollapseInputs */
/** @typedef {{}} Calendar_Sidebar_ExpandInputs */
/** @typedef {{}} Calendar_Tag_CurrentInputs */
/** @typedef {{}} Calendar_Tag_FilterInputs */
/** @typedef {{}} Calendar_Tag_GoneInputs */
/** @typedef {{}} Calendar_Tags_AllInputs */
/** @typedef {{ tz: NonNullable<unknown> }} Calendar_Time_ZoneInputs */
/** @typedef {{}} Calendar_TodayInputs */
/** @typedef {{}} Calendar_TruncatedInputs */
/** @typedef {{}} Calendar_UndoInputs */
/** @typedef {{}} Calendar_View_ListInputs */
/** @typedef {{}} Calendar_View_MonthInputs */
/** @typedef {{}} Calendar_View_WeekInputs */
/** @typedef {{}} Calendar_ViewsInputs */
/** @typedef {{}} Calendar_WaitingInputs */
/** @typedef {{}} Calendar_Waiting_ApprovalInputs */
/** @typedef {{}} Home_Empty_BodyInputs */
/** @typedef {{}} Home_Empty_TitleInputs */
/** @typedef {{}} Nav_New_PostInputs */
/** @typedef {{}} Onboarding_Agent_ApprovedInputs */
/** @typedef {{}} Onboarding_Agent_DraftInputs */
/** @typedef {{}} Onboarding_Agent_PublishedInputs */
/** @typedef {{}} Onboarding_Api_KeyInputs */
/** @typedef {{}} Onboarding_ChannelInputs */
/** @typedef {{ done: NonNullable<unknown> }} Onboarding_CountInputs */
/** @typedef {{}} Onboarding_DoneInputs */
/** @typedef {{}} Onboarding_HideInputs */
/** @typedef {{}} Onboarding_StepsInputs */
/** @typedef {{}} Onboarding_TitleInputs */
/** @typedef {{ count: NonNullable<unknown> }} Posts_ScheduledInputs */
import * as __en from "./en.js"
import * as __sk from "./sk.js"
import * as __cs from "./cs.js"
/**
* | output |
* | --- |
* | "Add channel" |
*
* @param {Calendar_Add_ChannelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_add_channel = /** @type {((inputs?: Calendar_Add_ChannelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Add_ChannelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_add_channel(inputs)
	if (locale === "cs") return __cs.calendar_add_channel(inputs)
	return __en.calendar_add_channel(inputs)
});
/**
* | output |
* | --- |
* | "Approved, not scheduled" |
*
* @param {Calendar_Approved_UnscheduledInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_approved_unscheduled = /** @type {((inputs?: Calendar_Approved_UnscheduledInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Approved_UnscheduledInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_approved_unscheduled(inputs)
	if (locale === "cs") return __cs.calendar_approved_unscheduled(inputs)
	return __en.calendar_approved_unscheduled(inputs)
});
/**
* | output |
* | --- |
* | "{channel} on {network}" |
*
* @param {Calendar_Channel_NetworkInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_channel_network = /** @type {((inputs: Calendar_Channel_NetworkInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Channel_NetworkInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_channel_network(inputs)
	if (locale === "cs") return __cs.calendar_channel_network(inputs)
	return __en.calendar_channel_network(inputs)
});
/**
* | output |
* | --- |
* | "{channel}: {state}" |
*
* @param {Calendar_Channel_StateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_channel_state = /** @type {((inputs: Calendar_Channel_StateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Channel_StateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_channel_state(inputs)
	if (locale === "cs") return __cs.calendar_channel_state(inputs)
	return __en.calendar_channel_state(inputs)
});
/**
* | output |
* | --- |
* | "{time}, {channel}, {state}: {text}" |
*
* @param {Calendar_Chip_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_chip_label = /** @type {((inputs: Calendar_Chip_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Chip_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_chip_label(inputs)
	if (locale === "cs") return __cs.calendar_chip_label(inputs)
	return __en.calendar_chip_label(inputs)
});
/**
* | output |
* | --- |
* | "{time}, {channels}: {text}" |
*
* @param {Calendar_Chip_Label_MixedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_chip_label_mixed = /** @type {((inputs: Calendar_Chip_Label_MixedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Chip_Label_MixedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_chip_label_mixed(inputs)
	if (locale === "cs") return __cs.calendar_chip_label_mixed(inputs)
	return __en.calendar_chip_label_mixed(inputs)
});
/**
* | output |
* | --- |
* | "{label}. {note}" |
*
* @param {Calendar_Chip_NoteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_chip_note = /** @type {((inputs: Calendar_Chip_NoteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Chip_NoteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_chip_note(inputs)
	if (locale === "cs") return __cs.calendar_chip_note(inputs)
	return __en.calendar_chip_note(inputs)
});
/**
* | output |
* | --- |
* | "{label}. Tags: {tags}" |
*
* @param {Calendar_Chip_TagsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_chip_tags = /** @type {((inputs: Calendar_Chip_TagsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Chip_TagsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_chip_tags(inputs)
	if (locale === "cs") return __cs.calendar_chip_tags(inputs)
	return __en.calendar_chip_tags(inputs)
});
/**
* | output |
* | --- |
* | "Close to another post" |
*
* @param {Calendar_CloseInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_close = /** @type {((inputs?: Calendar_CloseInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_CloseInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_close(inputs)
	if (locale === "cs") return __cs.calendar_close(inputs)
	return __en.calendar_close(inputs)
});
/**
* | output |
* | --- |
* | "Less than half an hour from another post on {channels}" |
*
* @param {Calendar_Close_ToInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_close_to = /** @type {((inputs: Calendar_Close_ToInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Close_ToInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_close_to(inputs)
	if (locale === "cs") return __cs.calendar_close_to(inputs)
	return __en.calendar_close_to(inputs)
});
/**
* | output |
* | --- |
* | "A published post can't be moved. You can make a copy for {when} and change it before you schedule it." |
*
* @param {Calendar_Copy_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_copy_body = /** @type {((inputs: Calendar_Copy_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Copy_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_copy_body(inputs)
	if (locale === "cs") return __cs.calendar_copy_body(inputs)
	return __en.calendar_copy_body(inputs)
});
/**
* | output |
* | --- |
* | "Cancel" |
*
* @param {Calendar_Copy_CancelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_copy_cancel = /** @type {((inputs?: Calendar_Copy_CancelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Copy_CancelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_copy_cancel(inputs)
	if (locale === "cs") return __cs.calendar_copy_cancel(inputs)
	return __en.calendar_copy_cancel(inputs)
});
/**
* | output |
* | --- |
* | "This post is already published. Shift and the arrow keys offer a copy for another day, today at the earliest." |
*
* @param {Calendar_Copy_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_copy_hint = /** @type {((inputs?: Calendar_Copy_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Copy_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_copy_hint(inputs)
	if (locale === "cs") return __cs.calendar_copy_hint(inputs)
	return __en.calendar_copy_hint(inputs)
});
/**
* | output |
* | --- |
* | "Duplicate this post?" |
*
* @param {Calendar_Copy_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_copy_title = /** @type {((inputs?: Calendar_Copy_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Copy_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_copy_title(inputs)
	if (locale === "cs") return __cs.calendar_copy_title(inputs)
	return __en.calendar_copy_title(inputs)
});
/**
* | output |
* | --- |
* | "Cover not set" |
*
* @param {Calendar_Cover_Not_SetInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_cover_not_set = /** @type {((inputs?: Calendar_Cover_Not_SetInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Cover_Not_SetInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_cover_not_set(inputs)
	if (locale === "cs") return __cs.calendar_cover_not_set(inputs)
	return __en.calendar_cover_not_set(inputs)
});
/**
* | output |
* | --- |
* | "Check the cover" |
*
* @param {Calendar_Cover_UnclearInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_cover_unclear = /** @type {((inputs?: Calendar_Cover_UnclearInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Cover_UnclearInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_cover_unclear(inputs)
	if (locale === "cs") return __cs.calendar_cover_unclear(inputs)
	return __en.calendar_cover_unclear(inputs)
});
/**
* | output |
* | --- |
* | "Create post" |
*
* @param {Calendar_Create_PostInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_create_post = /** @type {((inputs?: Calendar_Create_PostInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Create_PostInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_create_post(inputs)
	if (locale === "cs") return __cs.calendar_create_post(inputs)
	return __en.calendar_create_post(inputs)
});
/**
* | output |
* | --- |
* | "Customized" |
*
* @param {Calendar_CustomizedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_customized = /** @type {((inputs?: Calendar_CustomizedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_CustomizedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_customized(inputs)
	if (locale === "cs") return __cs.calendar_customized(inputs)
	return __en.calendar_customized(inputs)
});
/**
* | output |
* | --- |
* | "Customized for {channels}" |
*
* @param {Calendar_Customized_ForInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_customized_for = /** @type {((inputs: Calendar_Customized_ForInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Customized_ForInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_customized_for(inputs)
	if (locale === "cs") return __cs.calendar_customized_for(inputs)
	return __en.calendar_customized_for(inputs)
});
/**
* | output |
* | --- |
* | "Nothing planned" |
*
* @param {Calendar_Day_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_day_empty = /** @type {((inputs?: Calendar_Day_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Day_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_day_empty(inputs)
	if (locale === "cs") return __cs.calendar_day_empty(inputs)
	return __en.calendar_day_empty(inputs)
});
/**
* | output |
* | --- |
* | "Edited {when}" |
*
* @param {Calendar_Draft_UpdatedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_draft_updated = /** @type {((inputs: Calendar_Draft_UpdatedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Draft_UpdatedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_draft_updated(inputs)
	if (locale === "cs") return __cs.calendar_draft_updated(inputs)
	return __en.calendar_draft_updated(inputs)
});
/**
* | output |
* | --- |
* | "Drafts" |
*
* @param {Calendar_DraftsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_drafts = /** @type {((inputs?: Calendar_DraftsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_DraftsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_drafts(inputs)
	if (locale === "cs") return __cs.calendar_drafts(inputs)
	return __en.calendar_drafts(inputs)
});
/**
* | output |
* | --- |
* | "No drafts." |
*
* @param {Calendar_Drafts_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_drafts_empty = /** @type {((inputs?: Calendar_Drafts_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Drafts_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_drafts_empty(inputs)
	if (locale === "cs") return __cs.calendar_drafts_empty(inputs)
	return __en.calendar_drafts_empty(inputs)
});
/**
* | output |
* | --- |
* | "Open" |
*
* @param {Calendar_Entry_OpenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_entry_open = /** @type {((inputs?: Calendar_Entry_OpenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Entry_OpenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_entry_open(inputs)
	if (locale === "cs") return __cs.calendar_entry_open(inputs)
	return __en.calendar_entry_open(inputs)
});
/**
* | output |
* | --- |
* | "Post options: {text}" |
*
* @param {Calendar_Entry_OptionsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_entry_options = /** @type {((inputs: Calendar_Entry_OptionsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Entry_OptionsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_entry_options(inputs)
	if (locale === "cs") return __cs.calendar_entry_options(inputs)
	return __en.calendar_entry_options(inputs)
});
/**
* | output |
* | --- |
* | "Preview" |
*
* @param {Calendar_Entry_PreviewInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_entry_preview = /** @type {((inputs?: Calendar_Entry_PreviewInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Entry_PreviewInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_entry_preview(inputs)
	if (locale === "cs") return __cs.calendar_entry_preview(inputs)
	return __en.calendar_entry_preview(inputs)
});
/**
* | output |
* | --- |
* | "Default channels" |
*
* @param {Calendar_Import_ChannelsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_channels = /** @type {((inputs?: Calendar_Import_ChannelsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_ChannelsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_channels(inputs)
	if (locale === "cs") return __cs.calendar_import_channels(inputs)
	return __en.calendar_import_channels(inputs)
});
/**
* | output |
* | --- |
* | "For rows whose channels column is empty. In the column, list channel handles separated by commas or spaces." |
*
* @param {Calendar_Import_Channels_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_channels_hint = /** @type {((inputs?: Calendar_Import_Channels_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Channels_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_channels_hint(inputs)
	if (locale === "cs") return __cs.calendar_import_channels_hint(inputs)
	return __en.calendar_import_channels_hint(inputs)
});
/**
* | output |
* | --- |
* | "Checking the file…" |
*
* @param {Calendar_Import_CheckingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_checking = /** @type {((inputs?: Calendar_Import_CheckingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_CheckingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_checking(inputs)
	if (locale === "cs") return __cs.calendar_import_checking(inputs)
	return __en.calendar_import_checking(inputs)
});
/**
* | output |
* | --- |
* | "{channel} can't publish a text-only post." |
*
* @param {Calendar_Import_Error_ChannelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_channel = /** @type {((inputs: Calendar_Import_Error_ChannelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_ChannelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_channel(inputs)
	if (locale === "cs") return __cs.calendar_import_error_channel(inputs)
	return __en.calendar_import_error_channel(inputs)
});
/**
* | output |
* | --- |
* | "{channel} can't publish this media." |
*
* @param {Calendar_Import_Error_Channel_MediaInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_channel_media = /** @type {((inputs: Calendar_Import_Error_Channel_MediaInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_Channel_MediaInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_channel_media(inputs)
	if (locale === "cs") return __cs.calendar_import_error_channel_media(inputs)
	return __en.calendar_import_error_channel_media(inputs)
});
/**
* | output |
* | --- |
* | "Fill in the channels column or pick default channels." |
*
* @param {Calendar_Import_Error_ChannelsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_channels = /** @type {((inputs?: Calendar_Import_Error_ChannelsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_ChannelsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_channels(inputs)
	if (locale === "cs") return __cs.calendar_import_error_channels(inputs)
	return __en.calendar_import_error_channels(inputs)
});
/**
* | output |
* | --- |
* | "Unknown column “{name}”. Use text, channels, date, time and media." |
*
* @param {Calendar_Import_Error_ColumnInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_column = /** @type {((inputs: Calendar_Import_Error_ColumnInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_ColumnInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_column(inputs)
	if (locale === "cs") return __cs.calendar_import_error_column(inputs)
	return __en.calendar_import_error_column(inputs)
});
/**
* | output |
* | --- |
* | "The column “{name}” appears twice." |
*
* @param {Calendar_Import_Error_Column_TwiceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_column_twice = /** @type {((inputs: Calendar_Import_Error_Column_TwiceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_Column_TwiceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_column_twice(inputs)
	if (locale === "cs") return __cs.calendar_import_error_column_twice(inputs)
	return __en.calendar_import_error_column_twice(inputs)
});
/**
* | output |
* | --- |
* | "Write the date as 2026-12-31 or 31.12.2026 and the time as 9:30, 09:30 or 09:30:00." |
*
* @param {Calendar_Import_Error_DateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_date = /** @type {((inputs?: Calendar_Import_Error_DateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_DateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_date(inputs)
	if (locale === "cs") return __cs.calendar_import_error_date(inputs)
	return __en.calendar_import_error_date(inputs)
});
/**
* | output |
* | --- |
* | "Fill in both the date and the time, or leave both empty." |
*
* @param {Calendar_Import_Error_Date_HalfInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_date_half = /** @type {((inputs?: Calendar_Import_Error_Date_HalfInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_Date_HalfInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_date_half(inputs)
	if (locale === "cs") return __cs.calendar_import_error_date_half(inputs)
	return __en.calendar_import_error_date_half(inputs)
});
/**
* | output |
* | --- |
* | "The file has no posts." |
*
* @param {Calendar_Import_Error_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_empty = /** @type {((inputs?: Calendar_Import_Error_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_empty(inputs)
	if (locale === "cs") return __cs.calendar_import_error_empty(inputs)
	return __en.calendar_import_error_empty(inputs)
});
/**
* | output |
* | --- |
* | "The file isn't saved as UTF-8. In Excel, use Save As and pick the type “CSV UTF-8”." |
*
* @param {Calendar_Import_Error_EncodingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_encoding = /** @type {((inputs?: Calendar_Import_Error_EncodingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_EncodingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_encoding(inputs)
	if (locale === "cs") return __cs.calendar_import_error_encoding(inputs)
	return __en.calendar_import_error_encoding(inputs)
});
/**
* | output |
* | --- |
* | "This row has more fields than the header." |
*
* @param {Calendar_Import_Error_FieldsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_fields = /** @type {((inputs?: Calendar_Import_Error_FieldsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_FieldsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_fields(inputs)
	if (locale === "cs") return __cs.calendar_import_error_fields(inputs)
	return __en.calendar_import_error_fields(inputs)
});
/**
* | output |
* | --- |
* | "No channel has the handle “{handle}”." |
*
* @param {Calendar_Import_Error_HandleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_handle = /** @type {((inputs: Calendar_Import_Error_HandleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_HandleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_handle(inputs)
	if (locale === "cs") return __cs.calendar_import_error_handle(inputs)
	return __en.calendar_import_error_handle(inputs)
});
/**
* | output |
* | --- |
* | "More than one channel has the handle “{handle}”." |
*
* @param {Calendar_Import_Error_Handle_TwiceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_handle_twice = /** @type {((inputs: Calendar_Import_Error_Handle_TwiceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_Handle_TwiceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_handle_twice(inputs)
	if (locale === "cs") return __cs.calendar_import_error_handle_twice(inputs)
	return __en.calendar_import_error_handle_twice(inputs)
});
/**
* | output |
* | --- |
* | "{channel}: {status}" |
*
* @param {Calendar_Import_Error_InactiveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_inactive = /** @type {((inputs: Calendar_Import_Error_InactiveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_InactiveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_inactive(inputs)
	if (locale === "cs") return __cs.calendar_import_error_inactive(inputs)
	return __en.calendar_import_error_inactive(inputs)
});
/**
* | output |
* | --- |
* | "The media link on {host} couldn't be fetched." |
*
* @param {Calendar_Import_Error_Media_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_media_failed = /** @type {((inputs: Calendar_Import_Error_Media_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_Media_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_media_failed(inputs)
	if (locale === "cs") return __cs.calendar_import_error_media_failed(inputs)
	return __en.calendar_import_error_media_failed(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "The file has more than {count} media link. Split it into smaller files." |
* | * | "The file has more than {count} media links. Split it into smaller files." |
*
* @param {Calendar_Import_Error_Media_File_Too_ManyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_media_file_too_many = /** @type {((inputs: Calendar_Import_Error_Media_File_Too_ManyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_Media_File_Too_ManyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_media_file_too_many(inputs)
	if (locale === "cs") return __cs.calendar_import_error_media_file_too_many(inputs)
	return __en.calendar_import_error_media_file_too_many(inputs)
});
/**
* | output |
* | --- |
* | "Media links must be https links, such as https://example.com/photo.jpg." |
*
* @param {Calendar_Import_Error_Media_LinkInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_media_link = /** @type {((inputs?: Calendar_Import_Error_Media_LinkInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_Media_LinkInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_media_link(inputs)
	if (locale === "cs") return __cs.calendar_import_error_media_link(inputs)
	return __en.calendar_import_error_media_link(inputs)
});
/**
* | output |
* | --- |
* | "A post can have images or one video, not both." |
*
* @param {Calendar_Import_Error_Media_MixInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_media_mix = /** @type {((inputs?: Calendar_Import_Error_Media_MixInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_Media_MixInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_media_mix(inputs)
	if (locale === "cs") return __cs.calendar_import_error_media_mix(inputs)
	return __en.calendar_import_error_media_mix(inputs)
});
/**
* | output |
* | --- |
* | "Too many media links are being imported right now. Pick the file again later to continue." |
*
* @param {Calendar_Import_Error_Media_Rate_LimitedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_media_rate_limited = /** @type {((inputs?: Calendar_Import_Error_Media_Rate_LimitedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_Media_Rate_LimitedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_media_rate_limited(inputs)
	if (locale === "cs") return __cs.calendar_import_error_media_rate_limited(inputs)
	return __en.calendar_import_error_media_rate_limited(inputs)
});
/**
* | output |
* | --- |
* | "The media from {host} can't be used." |
*
* @param {Calendar_Import_Error_Media_RejectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_media_rejected = /** @type {((inputs: Calendar_Import_Error_Media_RejectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_Media_RejectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_media_rejected(inputs)
	if (locale === "cs") return __cs.calendar_import_error_media_rejected(inputs)
	return __en.calendar_import_error_media_rejected(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "A row can have at most {count} media link." |
* | * | "A row can have at most {count} media links." |
*
* @param {Calendar_Import_Error_Media_Too_ManyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_media_too_many = /** @type {((inputs: Calendar_Import_Error_Media_Too_ManyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_Media_Too_ManyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_media_too_many(inputs)
	if (locale === "cs") return __cs.calendar_import_error_media_too_many(inputs)
	return __en.calendar_import_error_media_too_many(inputs)
});
/**
* | output |
* | --- |
* | "A quoted field isn't closed." |
*
* @param {Calendar_Import_Error_QuoteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_quote = /** @type {((inputs?: Calendar_Import_Error_QuoteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_QuoteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_quote(inputs)
	if (locale === "cs") return __cs.calendar_import_error_quote(inputs)
	return __en.calendar_import_error_quote(inputs)
});
/**
* | output |
* | --- |
* | "The file couldn't be read." |
*
* @param {Calendar_Import_Error_ReadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_read = /** @type {((inputs?: Calendar_Import_Error_ReadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_ReadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_read(inputs)
	if (locale === "cs") return __cs.calendar_import_error_read(inputs)
	return __en.calendar_import_error_read(inputs)
});
/**
* | output |
* | --- |
* | "The text is empty." |
*
* @param {Calendar_Import_Error_TextInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_text = /** @type {((inputs?: Calendar_Import_Error_TextInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_TextInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_text(inputs)
	if (locale === "cs") return __cs.calendar_import_error_text(inputs)
	return __en.calendar_import_error_text(inputs)
});
/**
* | output |
* | --- |
* | "The file needs a text column." |
*
* @param {Calendar_Import_Error_Text_ColumnInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_text_column = /** @type {((inputs?: Calendar_Import_Error_Text_ColumnInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_Text_ColumnInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_text_column(inputs)
	if (locale === "cs") return __cs.calendar_import_error_text_column(inputs)
	return __en.calendar_import_error_text_column(inputs)
});
/**
* | output |
* | --- |
* | "The file is too large to import at once. Split it into smaller files and import them one by one." |
*
* @param {Calendar_Import_Error_Too_LargeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_too_large = /** @type {((inputs?: Calendar_Import_Error_Too_LargeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_Too_LargeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_too_large(inputs)
	if (locale === "cs") return __cs.calendar_import_error_too_large(inputs)
	return __en.calendar_import_error_too_large(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "The file has more than {count} post. Split it into smaller files." |
* | * | "The file has more than {count} posts. Split it into smaller files." |
*
* @param {Calendar_Import_Error_Too_ManyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_error_too_many = /** @type {((inputs: Calendar_Import_Error_Too_ManyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Error_Too_ManyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_error_too_many(inputs)
	if (locale === "cs") return __cs.calendar_import_error_too_many(inputs)
	return __en.calendar_import_error_too_many(inputs)
});
/**
* | output |
* | --- |
* | "Download example CSV" |
*
* @param {Calendar_Import_ExampleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_example = /** @type {((inputs?: Calendar_Import_ExampleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_ExampleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_example(inputs)
	if (locale === "cs") return __cs.calendar_import_example(inputs)
	return __en.calendar_import_example(inputs)
});
/**
* | output |
* | --- |
* | "Hello! This post goes out at the date and time given." |
*
* @param {Calendar_Import_Example_FirstInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_example_first = /** @type {((inputs?: Calendar_Import_Example_FirstInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Example_FirstInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_example_first(inputs)
	if (locale === "cs") return __cs.calendar_import_example_first(inputs)
	return __en.calendar_import_example_first(inputs)
});
/**
* | output |
* | --- |
* | "The media link in the example is a placeholder and won't fetch. Put in your own link or leave the column empty." |
*
* @param {Calendar_Import_Example_MediaInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_example_media = /** @type {((inputs?: Calendar_Import_Example_MediaInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Example_MediaInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_example_media(inputs)
	if (locale === "cs") return __cs.calendar_import_example_media(inputs)
	return __en.calendar_import_example_media(inputs)
});
/**
* | output |
* | --- |
* | "This post takes the next free slot in the queue." |
*
* @param {Calendar_Import_Example_QueueInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_example_queue = /** @type {((inputs?: Calendar_Import_Example_QueueInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Example_QueueInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_example_queue(inputs)
	if (locale === "cs") return __cs.calendar_import_example_queue(inputs)
	return __en.calendar_import_example_queue(inputs)
});
/**
* | output |
* | --- |
* | "Stop fetching" |
*
* @param {Calendar_Import_Fetch_StopInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_fetch_stop = /** @type {((inputs?: Calendar_Import_Fetch_StopInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Fetch_StopInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_fetch_stop(inputs)
	if (locale === "cs") return __cs.calendar_import_fetch_stop(inputs)
	return __en.calendar_import_fetch_stop(inputs)
});
/**
* | output |
* | --- |
* | "Fetching stopped. Links that were already sent still finish in the media library. Pick the file again to continue." |
*
* @param {Calendar_Import_Fetch_StoppedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_fetch_stopped = /** @type {((inputs?: Calendar_Import_Fetch_StoppedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Fetch_StoppedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_fetch_stopped(inputs)
	if (locale === "cs") return __cs.calendar_import_fetch_stopped(inputs)
	return __en.calendar_import_fetch_stopped(inputs)
});
/**
* | totalPlural | output |
* | --- | --- |
* | "one" | "Fetching media: link {current} of {total}…" |
* | * | "Fetching media: link {current} of {total}…" |
*
* @param {Calendar_Import_FetchingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_fetching = /** @type {((inputs: Calendar_Import_FetchingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_FetchingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_fetching(inputs)
	if (locale === "cs") return __cs.calendar_import_fetching(inputs)
	return __en.calendar_import_fetching(inputs)
});
/**
* | output |
* | --- |
* | "CSV file" |
*
* @param {Calendar_Import_FileInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_file = /** @type {((inputs?: Calendar_Import_FileInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_FileInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_file(inputs)
	if (locale === "cs") return __cs.calendar_import_file(inputs)
	return __en.calendar_import_file(inputs)
});
/**
* | output |
* | --- |
* | "Importing…" |
*
* @param {Calendar_Import_ImportingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_importing = /** @type {((inputs?: Calendar_Import_ImportingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_ImportingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_importing(inputs)
	if (locale === "cs") return __cs.calendar_import_importing(inputs)
	return __en.calendar_import_importing(inputs)
});
/**
* | output |
* | --- |
* | "Each row becomes one post. Use the columns text, channels, date, time and media; only text is required. A row without a date and time goes to each channel's ..." |
*
* @param {Calendar_Import_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_intro = /** @type {((inputs?: Calendar_Import_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_intro(inputs)
	if (locale === "cs") return __cs.calendar_import_intro(inputs)
	return __en.calendar_import_intro(inputs)
});
/**
* | output |
* | --- |
* | "{channel}: {problem}" |
*
* @param {Calendar_Import_Issue_ChannelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_issue_channel = /** @type {((inputs: Calendar_Import_Issue_ChannelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Issue_ChannelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_issue_channel(inputs)
	if (locale === "cs") return __cs.calendar_import_issue_channel(inputs)
	return __en.calendar_import_issue_channel(inputs)
});
/**
* | output |
* | --- |
* | "The channel wasn't found. It may have been removed." |
*
* @param {Calendar_Import_Issue_Not_FoundInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_issue_not_found = /** @type {((inputs?: Calendar_Import_Issue_Not_FoundInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Issue_Not_FoundInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_issue_not_found(inputs)
	if (locale === "cs") return __cs.calendar_import_issue_not_found(inputs)
	return __en.calendar_import_issue_not_found(inputs)
});
/**
* | output |
* | --- |
* | "You don't have access to this channel." |
*
* @param {Calendar_Import_Issue_Out_Of_ScopeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_issue_out_of_scope = /** @type {((inputs?: Calendar_Import_Issue_Out_Of_ScopeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Issue_Out_Of_ScopeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_issue_out_of_scope(inputs)
	if (locale === "cs") return __cs.calendar_import_issue_out_of_scope(inputs)
	return __en.calendar_import_issue_out_of_scope(inputs)
});
/**
* | output |
* | --- |
* | "Your access doesn't allow posting here." |
*
* @param {Calendar_Import_Issue_Scope_MissingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_issue_scope_missing = /** @type {((inputs?: Calendar_Import_Issue_Scope_MissingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Issue_Scope_MissingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_issue_scope_missing(inputs)
	if (locale === "cs") return __cs.calendar_import_issue_scope_missing(inputs)
	return __en.calendar_import_issue_scope_missing(inputs)
});
/**
* | output |
* | --- |
* | "Line {line}: {problem}" |
*
* @param {Calendar_Import_LineInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_line = /** @type {((inputs: Calendar_Import_LineInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_LineInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_line(inputs)
	if (locale === "cs") return __cs.calendar_import_line(inputs)
	return __en.calendar_import_line(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "In the media column, list up to {count} https link, separated by spaces or \|. Links are fetched into the media library before the file is checked." |
* | * | "In the media column, list up to {count} https links, separated by spaces or \|. Links are fetched into the media library before the file is checked." |
*
* @param {Calendar_Import_Media_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_media_hint = /** @type {((inputs: Calendar_Import_Media_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Media_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_media_hint(inputs)
	if (locale === "cs") return __cs.calendar_import_media_hint(inputs)
	return __en.calendar_import_media_hint(inputs)
});
/**
* | output |
* | --- |
* | "No channel can publish a text-only post." |
*
* @param {Calendar_Import_No_ChannelsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_no_channels = /** @type {((inputs?: Calendar_Import_No_ChannelsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_No_ChannelsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_no_channels(inputs)
	if (locale === "cs") return __cs.calendar_import_no_channels(inputs)
	return __en.calendar_import_no_channels(inputs)
});
/**
* | output |
* | --- |
* | "Import CSV" |
*
* @param {Calendar_Import_OpenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_open = /** @type {((inputs?: Calendar_Import_OpenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_OpenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_open(inputs)
	if (locale === "cs") return __cs.calendar_import_open(inputs)
	return __en.calendar_import_open(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} problem to fix. Fix the file and pick it again." |
* | * | "{count} problems to fix. Fix the file and pick it again." |
*
* @param {Calendar_Import_ProblemsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_problems = /** @type {((inputs: Calendar_Import_ProblemsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_ProblemsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_problems(inputs)
	if (locale === "cs") return __cs.calendar_import_problems(inputs)
	return __en.calendar_import_problems(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} post is ready to import." |
* | * | "{count} posts are ready to import." |
*
* @param {Calendar_Import_ReadyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_ready = /** @type {((inputs: Calendar_Import_ReadyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_ReadyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_ready(inputs)
	if (locale === "cs") return __cs.calendar_import_ready(inputs)
	return __en.calendar_import_ready(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} post sent for approval." |
* | * | "{count} posts sent for approval." |
*
* @param {Calendar_Import_RequestedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_requested = /** @type {((inputs: Calendar_Import_RequestedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_RequestedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_requested(inputs)
	if (locale === "cs") return __cs.calendar_import_requested(inputs)
	return __en.calendar_import_requested(inputs)
});
/**
* | output |
* | --- |
* | "Posts without a date and time get no slot while they wait. Schedule them once they're approved." |
*
* @param {Calendar_Import_Requested_QueueInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_requested_queue = /** @type {((inputs?: Calendar_Import_Requested_QueueInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_Requested_QueueInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_requested_queue(inputs)
	if (locale === "cs") return __cs.calendar_import_requested_queue(inputs)
	return __en.calendar_import_requested_queue(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} post scheduled." |
* | * | "{count} posts scheduled." |
*
* @param {Calendar_Import_ScheduledInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_scheduled = /** @type {((inputs: Calendar_Import_ScheduledInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_ScheduledInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_scheduled(inputs)
	if (locale === "cs") return __cs.calendar_import_scheduled(inputs)
	return __en.calendar_import_scheduled(inputs)
});
/**
* | output |
* | --- |
* | "Import" |
*
* @param {Calendar_Import_SubmitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_submit = /** @type {((inputs?: Calendar_Import_SubmitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_SubmitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_submit(inputs)
	if (locale === "cs") return __cs.calendar_import_submit(inputs)
	return __en.calendar_import_submit(inputs)
});
/**
* | output |
* | --- |
* | "Import posts from a CSV file" |
*
* @param {Calendar_Import_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_import_title = /** @type {((inputs?: Calendar_Import_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Import_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_import_title(inputs)
	if (locale === "cs") return __cs.calendar_import_title(inputs)
	return __en.calendar_import_title(inputs)
});
/**
* | output |
* | --- |
* | "The calendar couldn't be loaded. Try again." |
*
* @param {Calendar_Load_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_load_failed = /** @type {((inputs?: Calendar_Load_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Load_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_load_failed(inputs)
	if (locale === "cs") return __cs.calendar_load_failed(inputs)
	return __en.calendar_load_failed(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "+{count} more" |
* | * | "+{count} more" |
*
* @param {Calendar_MoreInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_more = /** @type {((inputs: Calendar_MoreInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_MoreInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_more(inputs)
	if (locale === "cs") return __cs.calendar_more(inputs)
	return __en.calendar_more(inputs)
});
/**
* | output |
* | --- |
* | "+{count}" |
*
* @param {Calendar_More_ChannelsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_more_channels = /** @type {((inputs: Calendar_More_ChannelsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_More_ChannelsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_more_channels(inputs)
	if (locale === "cs") return __cs.calendar_more_channels(inputs)
	return __en.calendar_more_channels(inputs)
});
/**
* | output |
* | --- |
* | "This post needs an approval before it can be moved." |
*
* @param {Calendar_Move_ApprovalInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_move_approval = /** @type {((inputs?: Calendar_Move_ApprovalInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Move_ApprovalInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_move_approval(inputs)
	if (locale === "cs") return __cs.calendar_move_approval(inputs)
	return __en.calendar_move_approval(inputs)
});
/**
* | output |
* | --- |
* | "Someone else changed this post in the meantime. The calendar now shows the latest version." |
*
* @param {Calendar_Move_ChangedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_move_changed = /** @type {((inputs?: Calendar_Move_ChangedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Move_ChangedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_move_changed(inputs)
	if (locale === "cs") return __cs.calendar_move_changed(inputs)
	return __en.calendar_move_changed(inputs)
});
/**
* | output |
* | --- |
* | "This post may already be live. Open it to change its time." |
*
* @param {Calendar_Move_DuplicateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_move_duplicate = /** @type {((inputs?: Calendar_Move_DuplicateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Move_DuplicateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_move_duplicate(inputs)
	if (locale === "cs") return __cs.calendar_move_duplicate(inputs)
	return __en.calendar_move_duplicate(inputs)
});
/**
* | output |
* | --- |
* | "The post couldn't be moved. Try again." |
*
* @param {Calendar_Move_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_move_failed = /** @type {((inputs?: Calendar_Move_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Move_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_move_failed(inputs)
	if (locale === "cs") return __cs.calendar_move_failed(inputs)
	return __en.calendar_move_failed(inputs)
});
/**
* | output |
* | --- |
* | "Shift and the arrow keys move this post by a day or a week. All of its channels move together." |
*
* @param {Calendar_Move_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_move_hint = /** @type {((inputs?: Calendar_Move_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Move_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_move_hint(inputs)
	if (locale === "cs") return __cs.calendar_move_hint(inputs)
	return __en.calendar_move_hint(inputs)
});
/**
* | output |
* | --- |
* | "That time has already passed. Pick a later day." |
*
* @param {Calendar_Move_In_PastInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_move_in_past = /** @type {((inputs?: Calendar_Move_In_PastInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Move_In_PastInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_move_in_past(inputs)
	if (locale === "cs") return __cs.calendar_move_in_past(inputs)
	return __en.calendar_move_in_past(inputs)
});
/**
* | output |
* | --- |
* | "That time is outside the approved window, so the post needs approval again." |
*
* @param {Calendar_Move_ReapprovalInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_move_reapproval = /** @type {((inputs?: Calendar_Move_ReapprovalInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Move_ReapprovalInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_move_reapproval(inputs)
	if (locale === "cs") return __cs.calendar_move_reapproval(inputs)
	return __en.calendar_move_reapproval(inputs)
});
/**
* | output |
* | --- |
* | "This post can't be moved right now. It may already be publishing." |
*
* @param {Calendar_Move_UnavailableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_move_unavailable = /** @type {((inputs?: Calendar_Move_UnavailableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Move_UnavailableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_move_unavailable(inputs)
	if (locale === "cs") return __cs.calendar_move_unavailable(inputs)
	return __en.calendar_move_unavailable(inputs)
});
/**
* | output |
* | --- |
* | "Moved to {when}" |
*
* @param {Calendar_MovedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_moved = /** @type {((inputs: Calendar_MovedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_MovedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_moved(inputs)
	if (locale === "cs") return __cs.calendar_moved(inputs)
	return __en.calendar_moved(inputs)
});
/**
* | output |
* | --- |
* | "The API key can schedule this post again." |
*
* @param {Calendar_Moved_StandingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_moved_standing = /** @type {((inputs?: Calendar_Moved_StandingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Moved_StandingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_moved_standing(inputs)
	if (locale === "cs") return __cs.calendar_moved_standing(inputs)
	return __en.calendar_moved_standing(inputs)
});
/**
* | output |
* | --- |
* | "Move through the calendar" |
*
* @param {Calendar_NavigationInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_navigation = /** @type {((inputs?: Calendar_NavigationInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_NavigationInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_navigation(inputs)
	if (locale === "cs") return __cs.calendar_navigation(inputs)
	return __en.calendar_navigation(inputs)
});
/**
* | output |
* | --- |
* | "Create post: {when}" |
*
* @param {Calendar_New_Post_AtInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_new_post_at = /** @type {((inputs: Calendar_New_Post_AtInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_New_Post_AtInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_new_post_at(inputs)
	if (locale === "cs") return __cs.calendar_new_post_at(inputs)
	return __en.calendar_new_post_at(inputs)
});
/**
* | output |
* | --- |
* | "Next day" |
*
* @param {Calendar_Next_DayInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_next_day = /** @type {((inputs?: Calendar_Next_DayInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Next_DayInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_next_day(inputs)
	if (locale === "cs") return __cs.calendar_next_day(inputs)
	return __en.calendar_next_day(inputs)
});
/**
* | output |
* | --- |
* | "Next month" |
*
* @param {Calendar_Next_MonthInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_next_month = /** @type {((inputs?: Calendar_Next_MonthInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Next_MonthInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_next_month(inputs)
	if (locale === "cs") return __cs.calendar_next_month(inputs)
	return __en.calendar_next_month(inputs)
});
/**
* | output |
* | --- |
* | "Next week" |
*
* @param {Calendar_Next_WeekInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_next_week = /** @type {((inputs?: Calendar_Next_WeekInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Next_WeekInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_next_week(inputs)
	if (locale === "cs") return __cs.calendar_next_week(inputs)
	return __en.calendar_next_week(inputs)
});
/**
* | output |
* | --- |
* | "{when} in {tz}" |
*
* @param {Calendar_Own_TimeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_own_time = /** @type {((inputs: Calendar_Own_TimeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Own_TimeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_own_time(inputs)
	if (locale === "cs") return __cs.calendar_own_time(inputs)
	return __en.calendar_own_time(inputs)
});
/**
* | output |
* | --- |
* | "Previous day" |
*
* @param {Calendar_Previous_DayInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_previous_day = /** @type {((inputs?: Calendar_Previous_DayInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Previous_DayInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_previous_day(inputs)
	if (locale === "cs") return __cs.calendar_previous_day(inputs)
	return __en.calendar_previous_day(inputs)
});
/**
* | output |
* | --- |
* | "Previous month" |
*
* @param {Calendar_Previous_MonthInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_previous_month = /** @type {((inputs?: Calendar_Previous_MonthInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Previous_MonthInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_previous_month(inputs)
	if (locale === "cs") return __cs.calendar_previous_month(inputs)
	return __en.calendar_previous_month(inputs)
});
/**
* | output |
* | --- |
* | "Previous week" |
*
* @param {Calendar_Previous_WeekInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_previous_week = /** @type {((inputs?: Calendar_Previous_WeekInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Previous_WeekInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_previous_week(inputs)
	if (locale === "cs") return __cs.calendar_previous_week(inputs)
	return __en.calendar_previous_week(inputs)
});
/**
* | output |
* | --- |
* | "Clear" |
*
* @param {Calendar_Select_ClearInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_select_clear = /** @type {((inputs?: Calendar_Select_ClearInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Select_ClearInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_select_clear(inputs)
	if (locale === "cs") return __cs.calendar_select_clear(inputs)
	return __en.calendar_select_clear(inputs)
});
/**
* | output |
* | --- |
* | "At most {max} posts in one link." |
*
* @param {Calendar_Select_MaxInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_select_max = /** @type {((inputs: Calendar_Select_MaxInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Select_MaxInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_select_max(inputs)
	if (locale === "cs") return __cs.calendar_select_max(inputs)
	return __en.calendar_select_max(inputs)
});
/**
* | output |
* | --- |
* | "Select for review: {text}" |
*
* @param {Calendar_Select_PostInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_select_post = /** @type {((inputs: Calendar_Select_PostInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Select_PostInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_select_post(inputs)
	if (locale === "cs") return __cs.calendar_select_post(inputs)
	return __en.calendar_select_post(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} post selected" |
* | * | "{count} posts selected" |
*
* @param {Calendar_SelectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_selected = /** @type {((inputs: Calendar_SelectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_SelectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_selected(inputs)
	if (locale === "cs") return __cs.calendar_selected(inputs)
	return __en.calendar_selected(inputs)
});
/**
* | output |
* | --- |
* | "Share for review" |
*
* @param {Calendar_Share_ActionInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_action = /** @type {((inputs?: Calendar_Share_ActionInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_ActionInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_action(inputs)
	if (locale === "cs") return __cs.calendar_share_action(inputs)
	return __en.calendar_share_action(inputs)
});
/**
* | output |
* | --- |
* | "Cancel" |
*
* @param {Calendar_Share_CancelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_cancel = /** @type {((inputs?: Calendar_Share_CancelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_CancelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_cancel(inputs)
	if (locale === "cs") return __cs.calendar_share_cancel(inputs)
	return __en.calendar_share_cancel(inputs)
});
/**
* | output |
* | --- |
* | "They can comment" |
*
* @param {Calendar_Share_CommentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_comment = /** @type {((inputs?: Calendar_Share_CommentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_CommentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_comment(inputs)
	if (locale === "cs") return __cs.calendar_share_comment(inputs)
	return __en.calendar_share_comment(inputs)
});
/**
* | output |
* | --- |
* | "Link copied" |
*
* @param {Calendar_Share_CopiedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_copied = /** @type {((inputs?: Calendar_Share_CopiedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_CopiedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_copied(inputs)
	if (locale === "cs") return __cs.calendar_share_copied(inputs)
	return __en.calendar_share_copied(inputs)
});
/**
* | output |
* | --- |
* | "Copy link" |
*
* @param {Calendar_Share_CopyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_copy = /** @type {((inputs?: Calendar_Share_CopyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_CopyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_copy(inputs)
	if (locale === "cs") return __cs.calendar_share_copy(inputs)
	return __en.calendar_share_copy(inputs)
});
/**
* | output |
* | --- |
* | "Couldn't copy. Select the link and copy it yourself." |
*
* @param {Calendar_Share_Copy_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_copy_failed = /** @type {((inputs?: Calendar_Share_Copy_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_Copy_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_copy_failed(inputs)
	if (locale === "cs") return __cs.calendar_share_copy_failed(inputs)
	return __en.calendar_share_copy_failed(inputs)
});
/**
* | output |
* | --- |
* | "They can approve or reject" |
*
* @param {Calendar_Share_DecideInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_decide = /** @type {((inputs?: Calendar_Share_DecideInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_DecideInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_decide(inputs)
	if (locale === "cs") return __cs.calendar_share_decide(inputs)
	return __en.calendar_share_decide(inputs)
});
/**
* | output |
* | --- |
* | "Needs your right to approve these posts. They confirm with a code we email them, and their approval counts as yours. For posts that you or your API keys sent..." |
*
* @param {Calendar_Share_Decide_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_decide_hint = /** @type {((inputs?: Calendar_Share_Decide_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_Decide_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_decide_hint(inputs)
	if (locale === "cs") return __cs.calendar_share_decide_hint(inputs)
	return __en.calendar_share_decide_hint(inputs)
});
/**
* | output |
* | --- |
* | "The approval rules don't allow deciding through a review link, so they can't approve or reject. An owner or admin can turn it on under Settings, Approvals. P..." |
*
* @param {Calendar_Share_Decide_OffInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_decide_off = /** @type {((inputs?: Calendar_Share_Decide_OffInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_Decide_OffInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_decide_off(inputs)
	if (locale === "cs") return __cs.calendar_share_decide_off(inputs)
	return __en.calendar_share_decide_off(inputs)
});
/**
* | output |
* | --- |
* | "Some approval rules in this workspace don't allow deciding through a review link. They can't approve or reject the posts those rules cover." |
*
* @param {Calendar_Share_Decide_SomeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_decide_some = /** @type {((inputs?: Calendar_Share_Decide_SomeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_Decide_SomeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_decide_some(inputs)
	if (locale === "cs") return __cs.calendar_share_decide_some(inputs)
	return __en.calendar_share_decide_some(inputs)
});
/**
* | output |
* | --- |
* | "Done" |
*
* @param {Calendar_Share_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_done = /** @type {((inputs?: Calendar_Share_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_done(inputs)
	if (locale === "cs") return __cs.calendar_share_done(inputs)
	return __en.calendar_share_done(inputs)
});
/**
* | output |
* | --- |
* | "Their email" |
*
* @param {Calendar_Share_EmailInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_email = /** @type {((inputs?: Calendar_Share_EmailInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_EmailInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_email(inputs)
	if (locale === "cs") return __cs.calendar_share_email(inputs)
	return __en.calendar_share_email(inputs)
});
/**
* | output |
* | --- |
* | "Someone who isn't a member of this workspace. We email them the link." |
*
* @param {Calendar_Share_Email_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_email_hint = /** @type {((inputs?: Calendar_Share_Email_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_Email_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_email_hint(inputs)
	if (locale === "cs") return __cs.calendar_share_email_hint(inputs)
	return __en.calendar_share_email_hint(inputs)
});
/**
* | output |
* | --- |
* | "This isn't an email address." |
*
* @param {Calendar_Share_Email_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_email_invalid = /** @type {((inputs?: Calendar_Share_Email_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_Email_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_email_invalid(inputs)
	if (locale === "cs") return __cs.calendar_share_email_invalid(inputs)
	return __en.calendar_share_email_invalid(inputs)
});
/**
* | output |
* | --- |
* | "Enter their email." |
*
* @param {Calendar_Share_Email_MissingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_email_missing = /** @type {((inputs?: Calendar_Share_Email_MissingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_Email_MissingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_email_missing(inputs)
	if (locale === "cs") return __cs.calendar_share_email_missing(inputs)
	return __en.calendar_share_email_missing(inputs)
});
/**
* | output |
* | --- |
* | "The link works until" |
*
* @param {Calendar_Share_ExpiryInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_expiry = /** @type {((inputs?: Calendar_Share_ExpiryInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_ExpiryInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_expiry(inputs)
	if (locale === "cs") return __cs.calendar_share_expiry(inputs)
	return __en.calendar_share_expiry(inputs)
});
/**
* | output |
* | --- |
* | "At most 90 days from today." |
*
* @param {Calendar_Share_Expiry_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_expiry_hint = /** @type {((inputs?: Calendar_Share_Expiry_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_Expiry_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_expiry_hint(inputs)
	if (locale === "cs") return __cs.calendar_share_expiry_hint(inputs)
	return __en.calendar_share_expiry_hint(inputs)
});
/**
* | output |
* | --- |
* | "Pick a day from today up to 90 days ahead." |
*
* @param {Calendar_Share_Expiry_RangeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_expiry_range = /** @type {((inputs?: Calendar_Share_Expiry_RangeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_Expiry_RangeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_expiry_range(inputs)
	if (locale === "cs") return __cs.calendar_share_expiry_range(inputs)
	return __en.calendar_share_expiry_range(inputs)
});
/**
* | output |
* | --- |
* | "You can't share one of these posts." |
*
* @param {Calendar_Share_ForbiddenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_forbidden = /** @type {((inputs?: Calendar_Share_ForbiddenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_ForbiddenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_forbidden(inputs)
	if (locale === "cs") return __cs.calendar_share_forbidden(inputs)
	return __en.calendar_share_forbidden(inputs)
});
/**
* | output |
* | --- |
* | "You can't approve one of these posts, so they can't either." |
*
* @param {Calendar_Share_Forbidden_DecideInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_forbidden_decide = /** @type {((inputs?: Calendar_Share_Forbidden_DecideInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_Forbidden_DecideInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_forbidden_decide(inputs)
	if (locale === "cs") return __cs.calendar_share_forbidden_decide(inputs)
	return __en.calendar_share_forbidden_decide(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "One person outside the workspace sees this post as it stands and can comment on it." |
* | * | "One person outside the workspace sees these {count} posts as they stand and can comment on them." |
*
* @param {Calendar_Share_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_intro = /** @type {((inputs: Calendar_Share_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_intro(inputs)
	if (locale === "cs") return __cs.calendar_share_intro(inputs)
	return __en.calendar_share_intro(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "One person outside the workspace sees this post as it stands." |
* | * | "One person outside the workspace sees these {count} posts as they stand." |
*
* @param {Calendar_Share_Intro_ViewInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_intro_view = /** @type {((inputs: Calendar_Share_Intro_ViewInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_Intro_ViewInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_intro_view(inputs)
	if (locale === "cs") return __cs.calendar_share_intro_view(inputs)
	return __en.calendar_share_intro_view(inputs)
});
/**
* | output |
* | --- |
* | "We emailed the link to {email}." |
*
* @param {Calendar_Share_InvitedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_invited = /** @type {((inputs: Calendar_Share_InvitedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_InvitedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_invited(inputs)
	if (locale === "cs") return __cs.calendar_share_invited(inputs)
	return __en.calendar_share_invited(inputs)
});
/**
* | output |
* | --- |
* | "This person is a member of the workspace. Members review in the app." |
*
* @param {Calendar_Share_Is_MemberInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_is_member = /** @type {((inputs?: Calendar_Share_Is_MemberInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_Is_MemberInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_is_member(inputs)
	if (locale === "cs") return __cs.calendar_share_is_member(inputs)
	return __en.calendar_share_is_member(inputs)
});
/**
* | output |
* | --- |
* | "Language of their page" |
*
* @param {Calendar_Share_LanguageInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_language = /** @type {((inputs?: Calendar_Share_LanguageInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_LanguageInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_language(inputs)
	if (locale === "cs") return __cs.calendar_share_language(inputs)
	return __en.calendar_share_language(inputs)
});
/**
* | output |
* | --- |
* | "This server can't send email, so they couldn't get a code. Turn off approving, or set up email first." |
*
* @param {Calendar_Share_Mail_UnavailableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_mail_unavailable = /** @type {((inputs?: Calendar_Share_Mail_UnavailableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_Mail_UnavailableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_mail_unavailable(inputs)
	if (locale === "cs") return __cs.calendar_share_mail_unavailable(inputs)
	return __en.calendar_share_mail_unavailable(inputs)
});
/**
* | output |
* | --- |
* | "Their name (optional)" |
*
* @param {Calendar_Share_NameInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_name = /** @type {((inputs?: Calendar_Share_NameInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_NameInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_name(inputs)
	if (locale === "cs") return __cs.calendar_share_name(inputs)
	return __en.calendar_share_name(inputs)
});
/**
* | output |
* | --- |
* | "A post has no channel yet. Add a channel to every post first." |
*
* @param {Calendar_Share_No_DestinationsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_no_destinations = /** @type {((inputs?: Calendar_Share_No_DestinationsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_No_DestinationsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_no_destinations(inputs)
	if (locale === "cs") return __cs.calendar_share_no_destinations(inputs)
	return __en.calendar_share_no_destinations(inputs)
});
/**
* | output |
* | --- |
* | "A post was deleted in the meantime. Refresh and try again." |
*
* @param {Calendar_Share_Not_FoundInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_not_found = /** @type {((inputs?: Calendar_Share_Not_FoundInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_Not_FoundInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_not_found(inputs)
	if (locale === "cs") return __cs.calendar_share_not_found(inputs)
	return __en.calendar_share_not_found(inputs)
});
/**
* | output |
* | --- |
* | "The email to {email} didn't go out. Send them this link yourself." |
*
* @param {Calendar_Share_Not_InvitedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_not_invited = /** @type {((inputs: Calendar_Share_Not_InvitedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_Not_InvitedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_not_invited(inputs)
	if (locale === "cs") return __cs.calendar_share_not_invited(inputs)
	return __en.calendar_share_not_invited(inputs)
});
/**
* | output |
* | --- |
* | "This link is shown only now. You can revoke it under Settings, Review links." |
*
* @param {Calendar_Share_OnceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_once = /** @type {((inputs?: Calendar_Share_OnceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_OnceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_once(inputs)
	if (locale === "cs") return __cs.calendar_share_once(inputs)
	return __en.calendar_share_once(inputs)
});
/**
* | output |
* | --- |
* | "Making a link that lets someone approve needs your password." |
*
* @param {Calendar_Share_PasswordInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_password = /** @type {((inputs?: Calendar_Share_PasswordInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_PasswordInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_password(inputs)
	if (locale === "cs") return __cs.calendar_share_password(inputs)
	return __en.calendar_share_password(inputs)
});
/**
* | output |
* | --- |
* | "Review link ready" |
*
* @param {Calendar_Share_Ready_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_ready_title = /** @type {((inputs?: Calendar_Share_Ready_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_Ready_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_ready_title(inputs)
	if (locale === "cs") return __cs.calendar_share_ready_title(inputs)
	return __en.calendar_share_ready_title(inputs)
});
/**
* | output |
* | --- |
* | "Make link" |
*
* @param {Calendar_Share_SubmitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_share_submit = /** @type {((inputs?: Calendar_Share_SubmitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Share_SubmitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_share_submit(inputs)
	if (locale === "cs") return __cs.calendar_share_submit(inputs)
	return __en.calendar_share_submit(inputs)
});
/**
* | output |
* | --- |
* | "Hide the channel list" |
*
* @param {Calendar_Sidebar_CollapseInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_sidebar_collapse = /** @type {((inputs?: Calendar_Sidebar_CollapseInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Sidebar_CollapseInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_sidebar_collapse(inputs)
	if (locale === "cs") return __cs.calendar_sidebar_collapse(inputs)
	return __en.calendar_sidebar_collapse(inputs)
});
/**
* | output |
* | --- |
* | "Show the channel list" |
*
* @param {Calendar_Sidebar_ExpandInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_sidebar_expand = /** @type {((inputs?: Calendar_Sidebar_ExpandInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Sidebar_ExpandInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_sidebar_expand(inputs)
	if (locale === "cs") return __cs.calendar_sidebar_expand(inputs)
	return __en.calendar_sidebar_expand(inputs)
});
/**
* | output |
* | --- |
* | "Selected tag" |
*
* @param {Calendar_Tag_CurrentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_tag_current = /** @type {((inputs?: Calendar_Tag_CurrentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Tag_CurrentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_tag_current(inputs)
	if (locale === "cs") return __cs.calendar_tag_current(inputs)
	return __en.calendar_tag_current(inputs)
});
/**
* | output |
* | --- |
* | "Filter by tag" |
*
* @param {Calendar_Tag_FilterInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_tag_filter = /** @type {((inputs?: Calendar_Tag_FilterInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Tag_FilterInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_tag_filter(inputs)
	if (locale === "cs") return __cs.calendar_tag_filter(inputs)
	return __en.calendar_tag_filter(inputs)
});
/**
* | output |
* | --- |
* | "Deleted tag" |
*
* @param {Calendar_Tag_GoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_tag_gone = /** @type {((inputs?: Calendar_Tag_GoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Tag_GoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_tag_gone(inputs)
	if (locale === "cs") return __cs.calendar_tag_gone(inputs)
	return __en.calendar_tag_gone(inputs)
});
/**
* | output |
* | --- |
* | "All tags" |
*
* @param {Calendar_Tags_AllInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_tags_all = /** @type {((inputs?: Calendar_Tags_AllInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Tags_AllInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_tags_all(inputs)
	if (locale === "cs") return __cs.calendar_tags_all(inputs)
	return __en.calendar_tags_all(inputs)
});
/**
* | output |
* | --- |
* | "Times in {tz}" |
*
* @param {Calendar_Time_ZoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_time_zone = /** @type {((inputs: Calendar_Time_ZoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Time_ZoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_time_zone(inputs)
	if (locale === "cs") return __cs.calendar_time_zone(inputs)
	return __en.calendar_time_zone(inputs)
});
/**
* | output |
* | --- |
* | "Today" |
*
* @param {Calendar_TodayInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_today = /** @type {((inputs?: Calendar_TodayInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_TodayInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_today(inputs)
	if (locale === "cs") return __cs.calendar_today(inputs)
	return __en.calendar_today(inputs)
});
/**
* | output |
* | --- |
* | "This range has more posts than the calendar can show, so some are missing. Pick a shorter range to see them all." |
*
* @param {Calendar_TruncatedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_truncated = /** @type {((inputs?: Calendar_TruncatedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_TruncatedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_truncated(inputs)
	if (locale === "cs") return __cs.calendar_truncated(inputs)
	return __en.calendar_truncated(inputs)
});
/**
* | output |
* | --- |
* | "Undo" |
*
* @param {Calendar_UndoInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_undo = /** @type {((inputs?: Calendar_UndoInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_UndoInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_undo(inputs)
	if (locale === "cs") return __cs.calendar_undo(inputs)
	return __en.calendar_undo(inputs)
});
/**
* | output |
* | --- |
* | "List" |
*
* @param {Calendar_View_ListInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_view_list = /** @type {((inputs?: Calendar_View_ListInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_View_ListInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_view_list(inputs)
	if (locale === "cs") return __cs.calendar_view_list(inputs)
	return __en.calendar_view_list(inputs)
});
/**
* | output |
* | --- |
* | "Month" |
*
* @param {Calendar_View_MonthInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_view_month = /** @type {((inputs?: Calendar_View_MonthInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_View_MonthInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_view_month(inputs)
	if (locale === "cs") return __cs.calendar_view_month(inputs)
	return __en.calendar_view_month(inputs)
});
/**
* | output |
* | --- |
* | "Week" |
*
* @param {Calendar_View_WeekInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_view_week = /** @type {((inputs?: Calendar_View_WeekInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_View_WeekInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_view_week(inputs)
	if (locale === "cs") return __cs.calendar_view_week(inputs)
	return __en.calendar_view_week(inputs)
});
/**
* | output |
* | --- |
* | "Calendar view" |
*
* @param {Calendar_ViewsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_views = /** @type {((inputs?: Calendar_ViewsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_ViewsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_views(inputs)
	if (locale === "cs") return __cs.calendar_views(inputs)
	return __en.calendar_views(inputs)
});
/**
* | output |
* | --- |
* | "Waiting" |
*
* @param {Calendar_WaitingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_waiting = /** @type {((inputs?: Calendar_WaitingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_WaitingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_waiting(inputs)
	if (locale === "cs") return __cs.calendar_waiting(inputs)
	return __en.calendar_waiting(inputs)
});
/**
* | output |
* | --- |
* | "Waiting for approval" |
*
* @param {Calendar_Waiting_ApprovalInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const calendar_waiting_approval = /** @type {((inputs?: Calendar_Waiting_ApprovalInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Calendar_Waiting_ApprovalInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.calendar_waiting_approval(inputs)
	if (locale === "cs") return __cs.calendar_waiting_approval(inputs)
	return __en.calendar_waiting_approval(inputs)
});
/**
* | output |
* | --- |
* | "Posts you schedule will show up here." |
*
* @param {Home_Empty_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const home_empty_body = /** @type {((inputs?: Home_Empty_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Home_Empty_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.home_empty_body(inputs)
	if (locale === "cs") return __cs.home_empty_body(inputs)
	return __en.home_empty_body(inputs)
});
/**
* | output |
* | --- |
* | "Nothing scheduled yet" |
*
* @param {Home_Empty_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const home_empty_title = /** @type {((inputs?: Home_Empty_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Home_Empty_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.home_empty_title(inputs)
	if (locale === "cs") return __cs.home_empty_title(inputs)
	return __en.home_empty_title(inputs)
});
/**
* | output |
* | --- |
* | "New post" |
*
* @param {Nav_New_PostInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const nav_new_post = /** @type {((inputs?: Nav_New_PostInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Nav_New_PostInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.nav_new_post(inputs)
	if (locale === "cs") return __cs.nav_new_post(inputs)
	return __en.nav_new_post(inputs)
});
/**
* | output |
* | --- |
* | "Approve your agent's post" |
*
* @param {Onboarding_Agent_ApprovedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const onboarding_agent_approved = /** @type {((inputs?: Onboarding_Agent_ApprovedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Onboarding_Agent_ApprovedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.onboarding_agent_approved(inputs)
	if (locale === "cs") return __cs.onboarding_agent_approved(inputs)
	return __en.onboarding_agent_approved(inputs)
});
/**
* | output |
* | --- |
* | "Let your agent write a draft" |
*
* @param {Onboarding_Agent_DraftInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const onboarding_agent_draft = /** @type {((inputs?: Onboarding_Agent_DraftInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Onboarding_Agent_DraftInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.onboarding_agent_draft(inputs)
	if (locale === "cs") return __cs.onboarding_agent_draft(inputs)
	return __en.onboarding_agent_draft(inputs)
});
/**
* | output |
* | --- |
* | "See it published" |
*
* @param {Onboarding_Agent_PublishedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const onboarding_agent_published = /** @type {((inputs?: Onboarding_Agent_PublishedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Onboarding_Agent_PublishedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.onboarding_agent_published(inputs)
	if (locale === "cs") return __cs.onboarding_agent_published(inputs)
	return __en.onboarding_agent_published(inputs)
});
/**
* | output |
* | --- |
* | "Create an API key" |
*
* @param {Onboarding_Api_KeyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const onboarding_api_key = /** @type {((inputs?: Onboarding_Api_KeyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Onboarding_Api_KeyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.onboarding_api_key(inputs)
	if (locale === "cs") return __cs.onboarding_api_key(inputs)
	return __en.onboarding_api_key(inputs)
});
/**
* | output |
* | --- |
* | "Connect a channel" |
*
* @param {Onboarding_ChannelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const onboarding_channel = /** @type {((inputs?: Onboarding_ChannelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Onboarding_ChannelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.onboarding_channel(inputs)
	if (locale === "cs") return __cs.onboarding_channel(inputs)
	return __en.onboarding_channel(inputs)
});
/**
* | donePlural | output |
* | --- | --- |
* | "one" | "{done} of 5 done" |
* | * | "{done} of 5 done" |
*
* @param {Onboarding_CountInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const onboarding_count = /** @type {((inputs: Onboarding_CountInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Onboarding_CountInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.onboarding_count(inputs)
	if (locale === "cs") return __cs.onboarding_count(inputs)
	return __en.onboarding_count(inputs)
});
/**
* | output |
* | --- |
* | "Done" |
*
* @param {Onboarding_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const onboarding_done = /** @type {((inputs?: Onboarding_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Onboarding_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.onboarding_done(inputs)
	if (locale === "cs") return __cs.onboarding_done(inputs)
	return __en.onboarding_done(inputs)
});
/**
* | output |
* | --- |
* | "Hide" |
*
* @param {Onboarding_HideInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const onboarding_hide = /** @type {((inputs?: Onboarding_HideInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Onboarding_HideInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.onboarding_hide(inputs)
	if (locale === "cs") return __cs.onboarding_hide(inputs)
	return __en.onboarding_hide(inputs)
});
/**
* | output |
* | --- |
* | "All steps" |
*
* @param {Onboarding_StepsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const onboarding_steps = /** @type {((inputs?: Onboarding_StepsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Onboarding_StepsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.onboarding_steps(inputs)
	if (locale === "cs") return __cs.onboarding_steps(inputs)
	return __en.onboarding_steps(inputs)
});
/**
* | output |
* | --- |
* | "Get your agent posting" |
*
* @param {Onboarding_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const onboarding_title = /** @type {((inputs?: Onboarding_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Onboarding_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.onboarding_title(inputs)
	if (locale === "cs") return __cs.onboarding_title(inputs)
	return __en.onboarding_title(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} post scheduled" |
* | * | "{count} posts scheduled" |
*
* @param {Posts_ScheduledInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const posts_scheduled = /** @type {((inputs: Posts_ScheduledInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Posts_ScheduledInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.posts_scheduled(inputs)
	if (locale === "cs") return __cs.posts_scheduled(inputs)
	return __en.posts_scheduled(inputs)
});
import { getLocale, experimentalStaticLocale } from "../runtime.js"

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} Compose_Add_CommentInputs */
/** @typedef {{}} Compose_Add_ReplyInputs */
/** @typedef {{ name: NonNullable<unknown> }} Compose_Add_SignatureInputs */
/** @typedef {{}} Compose_Ai_BadgeInputs */
/** @typedef {{}} Compose_Ai_Generated_HintInputs */
/** @typedef {{ position: NonNullable<unknown> }} Compose_Ai_Generated_LabelInputs */
/** @typedef {{}} Compose_Alt_BadgeInputs */
/** @typedef {{ count: NonNullable<unknown> }} Compose_Alt_Text_HintInputs */
/** @typedef {{ position: NonNullable<unknown> }} Compose_Alt_Text_LabelInputs */
/** @typedef {{}} Compose_BackInputs */
/** @typedef {{}} Compose_Brand_ClearInputs */
/** @typedef {{ name: NonNullable<unknown> }} Compose_Brand_Clear_OfInputs */
/** @typedef {{}} Compose_Brand_Select_AllInputs */
/** @typedef {{ name: NonNullable<unknown> }} Compose_Brand_Select_All_OfInputs */
/** @typedef {{ max: NonNullable<unknown> }} Compose_Channel_Image_Too_LargeInputs */
/** @typedef {{}} Compose_Channel_Image_TypeInputs */
/** @typedef {{ max: NonNullable<unknown> }} Compose_Channel_Images_Too_LargeInputs */
/** @typedef {{}} Compose_Channel_Needs_ImageInputs */
/** @typedef {{}} Compose_Channel_Needs_VideoInputs */
/** @typedef {{ count: NonNullable<unknown> }} Compose_Channel_Too_Many_ImagesInputs */
/** @typedef {{}} Compose_Channel_UnsupportedInputs */
/** @typedef {{}} Compose_Channel_Video_UnsupportedInputs */
/** @typedef {{}} Compose_Channels_TitleInputs */
/** @typedef {{ channels: NonNullable<unknown> }} Compose_Check_ContentInputs */
/** @typedef {{}} Compose_Comment_DelayInputs */
/** @typedef {{}} Compose_Comment_LabelInputs */
/** @typedef {{}} Compose_Connect_ChannelInputs */
/** @typedef {{}} Compose_Consent_FirstInputs */
/** @typedef {{}} Compose_Copy_BehindInputs */
/** @typedef {{ channels: NonNullable<unknown> }} Compose_Copy_UnchangedInputs */
/** @typedef {{}} Compose_Cover_AiInputs */
/** @typedef {{ channels: NonNullable<unknown> }} Compose_Cover_By_Hand_OnInputs */
/** @typedef {{}} Compose_Cover_ChosenInputs */
/** @typedef {{}} Compose_Cover_DamagedInputs */
/** @typedef {{}} Compose_Cover_HintInputs */
/** @typedef {{}} Compose_Cover_LibraryInputs */
/** @typedef {{}} Compose_Cover_Library_EmptyInputs */
/** @typedef {{ date: NonNullable<unknown> }} Compose_Cover_Library_ImageInputs */
/** @typedef {{}} Compose_Cover_Library_MoreInputs */
/** @typedef {{}} Compose_Cover_MomentInputs */
/** @typedef {{}} Compose_Cover_Moment_PositionInputs */
/** @typedef {{}} Compose_Cover_Moment_UnplayableInputs */
/** @typedef {{}} Compose_Cover_Moment_UseInputs */
/** @typedef {{}} Compose_Cover_Moment_VideoInputs */
/** @typedef {{}} Compose_Cover_Moment_WaitInputs */
/** @typedef {{ channels: NonNullable<unknown> }} Compose_Cover_Not_OnInputs */
/** @typedef {{}} Compose_Cover_RemoveInputs */
/** @typedef {{}} Compose_Cover_ReplacedInputs */
/** @typedef {{ channels: NonNullable<unknown> }} Compose_Cover_Shown_OnInputs */
/** @typedef {{}} Compose_Cover_UploadInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Compose_CustomizeInputs */
/** @typedef {{}} Compose_CustomizedInputs */
/** @typedef {{ time: NonNullable<unknown> }} Compose_Delay_AfterInputs */
/** @typedef {{}} Compose_Delay_NoneInputs */
/** @typedef {{}} Compose_Discord_Ping_EveryoneInputs */
/** @typedef {{}} Compose_Discord_SilentInputs */
/** @typedef {{ channels: NonNullable<unknown> }} Compose_Edit_Canceled_NoteInputs */
/** @typedef {{}} Compose_Edit_Queue_NoteInputs */
/** @typedef {{}} Compose_Edit_Review_NoteInputs */
/** @typedef {{}} Compose_Edit_Series_NoteInputs */
/** @typedef {{}} Compose_Edit_Series_SkipInputs */
/** @typedef {{ position: NonNullable<unknown> }} Compose_Error_Ai_MarkedInputs */
/** @typedef {{}} Compose_Error_Approval_RequiredInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Compose_Error_Board_MissingInputs */
/** @typedef {{ channels: NonNullable<unknown> }} Compose_Error_Channel_GoneInputs */
/** @typedef {{}} Compose_Error_Cover_Ai_MarkedInputs */
/** @typedef {{}} Compose_Error_Cover_UploadInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Compose_Error_Cover_Upload_ChannelInputs */
/** @typedef {{}} Compose_Error_EmptyInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Compose_Error_Empty_ChannelInputs */
/** @typedef {{}} Compose_Error_FixInputs */
/** @typedef {{ position: NonNullable<unknown>, first: NonNullable<unknown> }} Compose_Error_Image_TwiceInputs */
/** @typedef {{}} Compose_Error_No_ChannelInputs */
/** @typedef {{}} Compose_Error_Now_DraftInputs */
/** @typedef {{}} Compose_Error_Post_ChangedInputs */
/** @typedef {{}} Compose_Error_TagsInputs */
/** @typedef {{}} Compose_Error_Tags_OpenedInputs */
/** @typedef {{}} Compose_Error_Tags_UnscheduledInputs */
/** @typedef {{ network: NonNullable<unknown>, channel: NonNullable<unknown> }} Compose_Error_Title_MissingInputs */
/** @typedef {{ position: NonNullable<unknown> }} Compose_Error_UploadInputs */
/** @typedef {{ position: NonNullable<unknown>, channel: NonNullable<unknown> }} Compose_Error_Upload_ChannelInputs */
/** @typedef {{ name: NonNullable<unknown> }} Compose_Group_Add_OfInputs */
/** @typedef {{}} Compose_GroupsInputs */
/** @typedef {{}} Compose_Image_AgainInputs */
/** @typedef {{}} Compose_Image_AiInputs */
/** @typedef {{ name: NonNullable<unknown> }} Compose_Image_Bad_TypeInputs */
/** @typedef {{}} Compose_Image_DamagedInputs */
/** @typedef {{ position: NonNullable<unknown> }} Compose_Image_DetailsInputs */
/** @typedef {{ position: NonNullable<unknown> }} Compose_Image_Move_DownInputs */
/** @typedef {{ position: NonNullable<unknown> }} Compose_Image_Move_UpInputs */
/** @typedef {{}} Compose_Image_No_AltInputs */
/** @typedef {{ position: NonNullable<unknown> }} Compose_Image_PositionInputs */
/** @typedef {{}} Compose_Image_ReplacedInputs */
/** @typedef {{ name: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Image_Too_BigInputs */
/** @typedef {{}} Compose_Images_AddInputs */
/** @typedef {{ count: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Images_HintInputs */
/** @typedef {{ count: NonNullable<unknown> }} Compose_Images_LimitInputs */
/** @typedef {{}} Compose_Images_TitleInputs */
/** @typedef {{}} Compose_InheritsInputs */
/** @typedef {{}} Compose_InsertInputs */
/** @typedef {{}} Compose_Insert_Saved_TextInputs */
/** @typedef {{}} Compose_Issue_Group_ChangedInputs */
/** @typedef {{}} Compose_Issue_Moment_GoneInputs */
/** @typedef {{}} Compose_Keep_DraftInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Compose_Main_OnlyInputs */
/** @typedef {{}} Compose_Media_ExclusiveInputs */
/** @typedef {{}} Compose_No_ChannelsInputs */
/** @typedef {{}} Compose_Out_DraftInputs */
/** @typedef {{}} Compose_Out_LabelInputs */
/** @typedef {{}} Compose_Out_NowInputs */
/** @typedef {{}} Compose_Out_QueueInputs */
/** @typedef {{}} Compose_Out_RequestInputs */
/** @typedef {{}} Compose_Out_Request_UntimedInputs */
/** @typedef {{}} Compose_Out_UnsetInputs */
/** @typedef {{}} Compose_Pinterest_BoardInputs */
/** @typedef {{}} Compose_Pinterest_Board_PickInputs */
/** @typedef {{}} Compose_Pinterest_LinkInputs */
/** @typedef {{}} Compose_Pinterest_Link_InvalidInputs */
/** @typedef {{}} Compose_Pinterest_Link_Too_LongInputs */
/** @typedef {{}} Compose_Pinterest_No_BoardsInputs */
/** @typedef {{}} Compose_Pinterest_OptionalInputs */
/** @typedef {{}} Compose_Pinterest_RequiredInputs */
/** @typedef {{}} Compose_Pinterest_TitleInputs */
/** @typedef {{ count: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Pinterest_Title_CountInputs */
/** @typedef {{}} Compose_Pinterest_Title_Too_LongInputs */
/** @typedef {{}} Compose_Preview_ChannelInputs */
/** @typedef {{}} Compose_Preview_EmptyInputs */
/** @typedef {{}} Compose_Refused_Channel_TwiceInputs */
/** @typedef {{}} Compose_Refused_Channel_UnavailableInputs */
/** @typedef {{}} Compose_Refused_Item_OrderInputs */
/** @typedef {{}} Compose_Refused_Many_VideosInputs */
/** @typedef {{}} Compose_Refused_Media_UnavailableInputs */
/** @typedef {{}} Compose_Refused_Mixed_MediaInputs */
/** @typedef {{}} Compose_Refused_Part_LiveInputs */
/** @typedef {{}} Compose_Refused_Publish_TypeInputs */
/** @typedef {{}} Compose_Refused_Repeated_MediaInputs */
/** @typedef {{}} Compose_Refused_Reply_MediaInputs */
/** @typedef {{}} Compose_Refused_Rich_ContentInputs */
/** @typedef {{}} Compose_Reload_PostInputs */
/** @typedef {{}} Compose_Remove_CommentInputs */
/** @typedef {{ position: NonNullable<unknown> }} Compose_Remove_ReplyInputs */
/** @typedef {{ position: NonNullable<unknown> }} Compose_Reply_DelayInputs */
/** @typedef {{ position: NonNullable<unknown> }} Compose_Reply_LabelInputs */
/** @typedef {{}} Compose_Start_Image_FailedInputs */
/** @typedef {{ name: NonNullable<unknown> }} Compose_Starter_AskInputs */
/** @typedef {{ name: NonNullable<unknown> }} Compose_Starter_FailedInputs */
/** @typedef {{ name: NonNullable<unknown> }} Compose_Starter_FilledInputs */
/** @typedef {{}} Compose_Starter_KeepInputs */
/** @typedef {{}} Compose_Starter_ReplaceInputs */
/** @typedef {{}} Compose_Tab_AllInputs */
/** @typedef {{}} Compose_Tab_ProblemsInputs */
/** @typedef {{}} Compose_Tabs_LabelInputs */
/** @typedef {{}} Compose_Text_LabelInputs */
/** @typedef {{}} Compose_Text_PlaceholderInputs */
/** @typedef {{}} Compose_TitleInputs */
/** @typedef {{}} Compose_Use_DefaultInputs */
/** @typedef {{}} Compose_Video_AgainInputs */
/** @typedef {{}} Compose_Video_Ai_LabelInputs */
/** @typedef {{}} Compose_Video_Ai_MarkedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Compose_Video_Alt_HintInputs */
/** @typedef {{}} Compose_Video_Alt_LabelInputs */
/** @typedef {{}} Compose_Video_BackInputs */
/** @typedef {{ name: NonNullable<unknown> }} Compose_Video_Bad_TypeInputs */
/** @typedef {{}} Compose_Video_ClearedInputs */
/** @typedef {{}} Compose_Video_Cleared_MomentInputs */
/** @typedef {{}} Compose_Video_DamagedInputs */
/** @typedef {{}} Compose_Video_Damaged_MomentInputs */
/** @typedef {{}} Compose_Video_ExistingInputs */
/** @typedef {{ max: NonNullable<unknown> }} Compose_Video_HintInputs */
/** @typedef {{}} Compose_Video_LimitInputs */
/** @typedef {{}} Compose_Video_OtherInputs */
/** @typedef {{ name: NonNullable<unknown> }} Compose_Video_PreviewInputs */
/** @typedef {{}} Compose_Video_ProcessingInputs */
/** @typedef {{}} Compose_Video_ProgressInputs */
/** @typedef {{}} Compose_Video_ReadyInputs */
/** @typedef {{ duration: NonNullable<unknown> }} Compose_Video_Ready_DurationInputs */
/** @typedef {{}} Compose_Video_RetryInputs */
/** @typedef {{ name: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Video_Too_BigInputs */
/** @typedef {{ percent: NonNullable<unknown> }} Compose_Video_UploadingInputs */
/** @typedef {{}} Compose_Youtube_AudienceInputs */
/** @typedef {{}} Compose_Youtube_Audience_DefaultInputs */
/** @typedef {{}} Compose_Youtube_First_LineInputs */
/** @typedef {{}} Compose_Youtube_KidsInputs */
/** @typedef {{}} Compose_Youtube_Not_KidsInputs */
/** @typedef {{}} Compose_Youtube_PrivateInputs */
/** @typedef {{}} Compose_Youtube_PublicInputs */
/** @typedef {{}} Compose_Youtube_RequiredInputs */
/** @typedef {{ tag: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Youtube_Tag_Too_LongInputs */
/** @typedef {{ tag: NonNullable<unknown> }} Compose_Youtube_Tag_Too_ShortInputs */
/** @typedef {{}} Compose_Youtube_TagsInputs */
/** @typedef {{ chars: NonNullable<unknown> }} Compose_Youtube_Tags_CharsInputs */
/** @typedef {{}} Compose_Youtube_Tags_HintInputs */
/** @typedef {{}} Compose_Youtube_Tags_Too_LongInputs */
/** @typedef {{}} Compose_Youtube_TitleInputs */
/** @typedef {{ chars: NonNullable<unknown> }} Compose_Youtube_Title_CharsInputs */
/** @typedef {{ count: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Youtube_Title_CountInputs */
/** @typedef {{}} Compose_Youtube_Title_Too_LongInputs */
/** @typedef {{}} Compose_Youtube_UnlistedInputs */
/** @typedef {{}} Compose_Youtube_VisibilityInputs */
import * as __en from "./en.js"
import * as __sk from "./sk.js"
import * as __cs from "./cs.js"
/**
* | output |
* | --- |
* | "Add first comment" |
*
* @param {Compose_Add_CommentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_add_comment = /** @type {((inputs?: Compose_Add_CommentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Add_CommentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_add_comment(inputs)
	if (locale === "cs") return __cs.compose_add_comment(inputs)
	return __en.compose_add_comment(inputs)
});
/**
* | output |
* | --- |
* | "Add reply" |
*
* @param {Compose_Add_ReplyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_add_reply = /** @type {((inputs?: Compose_Add_ReplyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Add_ReplyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_add_reply(inputs)
	if (locale === "cs") return __cs.compose_add_reply(inputs)
	return __en.compose_add_reply(inputs)
});
/**
* | output |
* | --- |
* | "Add signature “{name}”" |
*
* @param {Compose_Add_SignatureInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_add_signature = /** @type {((inputs: Compose_Add_SignatureInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Add_SignatureInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_add_signature(inputs)
	if (locale === "cs") return __cs.compose_add_signature(inputs)
	return __en.compose_add_signature(inputs)
});
/**
* | output |
* | --- |
* | "AI" |
*
* @param {Compose_Ai_BadgeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_ai_badge = /** @type {((inputs?: Compose_Ai_BadgeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Ai_BadgeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_ai_badge(inputs)
	if (locale === "cs") return __cs.compose_ai_badge(inputs)
	return __en.compose_ai_badge(inputs)
});
/**
* | output |
* | --- |
* | "Instagram marks it as made with AI. The other networks have no such label." |
*
* @param {Compose_Ai_Generated_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_ai_generated_hint = /** @type {((inputs?: Compose_Ai_Generated_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Ai_Generated_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_ai_generated_hint(inputs)
	if (locale === "cs") return __cs.compose_ai_generated_hint(inputs)
	return __en.compose_ai_generated_hint(inputs)
});
/**
* | output |
* | --- |
* | "Image {position} is AI-generated" |
*
* @param {Compose_Ai_Generated_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_ai_generated_label = /** @type {((inputs: Compose_Ai_Generated_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Ai_Generated_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_ai_generated_label(inputs)
	if (locale === "cs") return __cs.compose_ai_generated_label(inputs)
	return __en.compose_ai_generated_label(inputs)
});
/**
* | output |
* | --- |
* | "ALT" |
*
* @param {Compose_Alt_BadgeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_alt_badge = /** @type {((inputs?: Compose_Alt_BadgeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Alt_BadgeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_alt_badge(inputs)
	if (locale === "cs") return __cs.compose_alt_badge(inputs)
	return __en.compose_alt_badge(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "Describe the image for people who can't see it. Up to {count} character." |
* | * | "Describe the image for people who can't see it. Up to {count} characters." |
*
* @param {Compose_Alt_Text_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_alt_text_hint = /** @type {((inputs: Compose_Alt_Text_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Alt_Text_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_alt_text_hint(inputs)
	if (locale === "cs") return __cs.compose_alt_text_hint(inputs)
	return __en.compose_alt_text_hint(inputs)
});
/**
* | output |
* | --- |
* | "Alt text for image {position}" |
*
* @param {Compose_Alt_Text_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_alt_text_label = /** @type {((inputs: Compose_Alt_Text_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Alt_Text_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_alt_text_label(inputs)
	if (locale === "cs") return __cs.compose_alt_text_label(inputs)
	return __en.compose_alt_text_label(inputs)
});
/**
* | output |
* | --- |
* | "Back" |
*
* @param {Compose_BackInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_back = /** @type {((inputs?: Compose_BackInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_BackInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_back(inputs)
	if (locale === "cs") return __cs.compose_back(inputs)
	return __en.compose_back(inputs)
});
/**
* | output |
* | --- |
* | "Clear" |
*
* @param {Compose_Brand_ClearInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_brand_clear = /** @type {((inputs?: Compose_Brand_ClearInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Brand_ClearInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_brand_clear(inputs)
	if (locale === "cs") return __cs.compose_brand_clear(inputs)
	return __en.compose_brand_clear(inputs)
});
/**
* | output |
* | --- |
* | "Clear the channels of {name}" |
*
* @param {Compose_Brand_Clear_OfInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_brand_clear_of = /** @type {((inputs: Compose_Brand_Clear_OfInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Brand_Clear_OfInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_brand_clear_of(inputs)
	if (locale === "cs") return __cs.compose_brand_clear_of(inputs)
	return __en.compose_brand_clear_of(inputs)
});
/**
* | output |
* | --- |
* | "Select all" |
*
* @param {Compose_Brand_Select_AllInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_brand_select_all = /** @type {((inputs?: Compose_Brand_Select_AllInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Brand_Select_AllInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_brand_select_all(inputs)
	if (locale === "cs") return __cs.compose_brand_select_all(inputs)
	return __en.compose_brand_select_all(inputs)
});
/**
* | output |
* | --- |
* | "Select all channels of {name}" |
*
* @param {Compose_Brand_Select_All_OfInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_brand_select_all_of = /** @type {((inputs: Compose_Brand_Select_All_OfInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Brand_Select_All_OfInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_brand_select_all_of(inputs)
	if (locale === "cs") return __cs.compose_brand_select_all_of(inputs)
	return __en.compose_brand_select_all_of(inputs)
});
/**
* | output |
* | --- |
* | "An image is larger than the {max} this network accepts." |
*
* @param {Compose_Channel_Image_Too_LargeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_channel_image_too_large = /** @type {((inputs: Compose_Channel_Image_Too_LargeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Channel_Image_Too_LargeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_channel_image_too_large(inputs)
	if (locale === "cs") return __cs.compose_channel_image_too_large(inputs)
	return __en.compose_channel_image_too_large(inputs)
});
/**
* | output |
* | --- |
* | "This network doesn't accept the format of an attached image." |
*
* @param {Compose_Channel_Image_TypeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_channel_image_type = /** @type {((inputs?: Compose_Channel_Image_TypeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Channel_Image_TypeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_channel_image_type(inputs)
	if (locale === "cs") return __cs.compose_channel_image_type(inputs)
	return __en.compose_channel_image_type(inputs)
});
/**
* | output |
* | --- |
* | "Together, the images are larger than the {max} this network accepts." |
*
* @param {Compose_Channel_Images_Too_LargeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_channel_images_too_large = /** @type {((inputs: Compose_Channel_Images_Too_LargeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Channel_Images_Too_LargeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_channel_images_too_large(inputs)
	if (locale === "cs") return __cs.compose_channel_images_too_large(inputs)
	return __en.compose_channel_images_too_large(inputs)
});
/**
* | output |
* | --- |
* | "Needs an image or a video." |
*
* @param {Compose_Channel_Needs_ImageInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_channel_needs_image = /** @type {((inputs?: Compose_Channel_Needs_ImageInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Channel_Needs_ImageInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_channel_needs_image(inputs)
	if (locale === "cs") return __cs.compose_channel_needs_image(inputs)
	return __en.compose_channel_needs_image(inputs)
});
/**
* | output |
* | --- |
* | "Needs a video." |
*
* @param {Compose_Channel_Needs_VideoInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_channel_needs_video = /** @type {((inputs?: Compose_Channel_Needs_VideoInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Channel_Needs_VideoInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_channel_needs_video(inputs)
	if (locale === "cs") return __cs.compose_channel_needs_video(inputs)
	return __en.compose_channel_needs_video(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "This network accepts at most {count} image." |
* | * | "This network accepts at most {count} images." |
*
* @param {Compose_Channel_Too_Many_ImagesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_channel_too_many_images = /** @type {((inputs: Compose_Channel_Too_Many_ImagesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Channel_Too_Many_ImagesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_channel_too_many_images(inputs)
	if (locale === "cs") return __cs.compose_channel_too_many_images(inputs)
	return __en.compose_channel_too_many_images(inputs)
});
/**
* | output |
* | --- |
* | "Posting to this network isn't supported yet." |
*
* @param {Compose_Channel_UnsupportedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_channel_unsupported = /** @type {((inputs?: Compose_Channel_UnsupportedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Channel_UnsupportedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_channel_unsupported(inputs)
	if (locale === "cs") return __cs.compose_channel_unsupported(inputs)
	return __en.compose_channel_unsupported(inputs)
});
/**
* | output |
* | --- |
* | "Video isn't supported on this network yet." |
*
* @param {Compose_Channel_Video_UnsupportedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_channel_video_unsupported = /** @type {((inputs?: Compose_Channel_Video_UnsupportedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Channel_Video_UnsupportedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_channel_video_unsupported(inputs)
	if (locale === "cs") return __cs.compose_channel_video_unsupported(inputs)
	return __en.compose_channel_video_unsupported(inputs)
});
/**
* | output |
* | --- |
* | "Channels" |
*
* @param {Compose_Channels_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_channels_title = /** @type {((inputs?: Compose_Channels_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Channels_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_channels_title(inputs)
	if (locale === "cs") return __cs.compose_channels_title(inputs)
	return __en.compose_channels_title(inputs)
});
/**
* | output |
* | --- |
* | "Check the content for {channels}." |
*
* @param {Compose_Check_ContentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_check_content = /** @type {((inputs: Compose_Check_ContentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Check_ContentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_check_content(inputs)
	if (locale === "cs") return __cs.compose_check_content(inputs)
	return __en.compose_check_content(inputs)
});
/**
* | output |
* | --- |
* | "Delay of the first comment" |
*
* @param {Compose_Comment_DelayInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_comment_delay = /** @type {((inputs?: Compose_Comment_DelayInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Comment_DelayInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_comment_delay(inputs)
	if (locale === "cs") return __cs.compose_comment_delay(inputs)
	return __en.compose_comment_delay(inputs)
});
/**
* | output |
* | --- |
* | "First comment" |
*
* @param {Compose_Comment_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_comment_label = /** @type {((inputs?: Compose_Comment_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Comment_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_comment_label(inputs)
	if (locale === "cs") return __cs.compose_comment_label(inputs)
	return __en.compose_comment_label(inputs)
});
/**
* | output |
* | --- |
* | "Connect a channel" |
*
* @param {Compose_Connect_ChannelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_connect_channel = /** @type {((inputs?: Compose_Connect_ChannelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Connect_ChannelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_connect_channel(inputs)
	if (locale === "cs") return __cs.compose_connect_channel(inputs)
	return __en.compose_connect_channel(inputs)
});
/**
* | output |
* | --- |
* | "Finish the TikTok settings first" |
*
* @param {Compose_Consent_FirstInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_consent_first = /** @type {((inputs?: Compose_Consent_FirstInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Consent_FirstInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_consent_first(inputs)
	if (locale === "cs") return __cs.compose_consent_first(inputs)
	return __en.compose_consent_first(inputs)
});
/**
* | output |
* | --- |
* | "The content in All channels has changed since you last edited this version. Check that this version still fits." |
*
* @param {Compose_Copy_BehindInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_copy_behind = /** @type {((inputs?: Compose_Copy_BehindInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Copy_BehindInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_copy_behind(inputs)
	if (locale === "cs") return __cs.compose_copy_behind(inputs)
	return __en.compose_copy_behind(inputs)
});
/**
* | output |
* | --- |
* | "This change doesn't reach {channels}. Customized content stays as it is." |
*
* @param {Compose_Copy_UnchangedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_copy_unchanged = /** @type {((inputs: Compose_Copy_UnchangedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Copy_UnchangedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_copy_unchanged(inputs)
	if (locale === "cs") return __cs.compose_copy_unchanged(inputs)
	return __en.compose_copy_unchanged(inputs)
});
/**
* | output |
* | --- |
* | "The cover is AI-generated" |
*
* @param {Compose_Cover_AiInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_cover_ai = /** @type {((inputs?: Compose_Cover_AiInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Cover_AiInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_cover_ai(inputs)
	if (locale === "cs") return __cs.compose_cover_ai(inputs)
	return __en.compose_cover_ai(inputs)
});
/**
* | output |
* | --- |
* | "You set it yourself when you publish: {channels}" |
*
* @param {Compose_Cover_By_Hand_OnInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_cover_by_hand_on = /** @type {((inputs: Compose_Cover_By_Hand_OnInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Cover_By_Hand_OnInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_cover_by_hand_on(inputs)
	if (locale === "cs") return __cs.compose_cover_by_hand_on(inputs)
	return __en.compose_cover_by_hand_on(inputs)
});
/**
* | output |
* | --- |
* | "Chosen cover" |
*
* @param {Compose_Cover_ChosenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_cover_chosen = /** @type {((inputs?: Compose_Cover_ChosenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Cover_ChosenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_cover_chosen(inputs)
	if (locale === "cs") return __cs.compose_cover_chosen(inputs)
	return __en.compose_cover_chosen(inputs)
});
/**
* | output |
* | --- |
* | "The stored file of this cover is damaged or missing. You can save the draft as it is. To publish it where the cover is shown, add the image again, choose ano..." |
*
* @param {Compose_Cover_DamagedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_cover_damaged = /** @type {((inputs?: Compose_Cover_DamagedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Cover_DamagedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_cover_damaged(inputs)
	if (locale === "cs") return __cs.compose_cover_damaged(inputs)
	return __en.compose_cover_damaged(inputs)
});
/**
* | output |
* | --- |
* | "The picture people see before they play the video. Without one, the network picks it." |
*
* @param {Compose_Cover_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_cover_hint = /** @type {((inputs?: Compose_Cover_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Cover_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_cover_hint(inputs)
	if (locale === "cs") return __cs.compose_cover_hint(inputs)
	return __en.compose_cover_hint(inputs)
});
/**
* | output |
* | --- |
* | "Choose from the library" |
*
* @param {Compose_Cover_LibraryInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_cover_library = /** @type {((inputs?: Compose_Cover_LibraryInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Cover_LibraryInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_cover_library(inputs)
	if (locale === "cs") return __cs.compose_cover_library(inputs)
	return __en.compose_cover_library(inputs)
});
/**
* | output |
* | --- |
* | "There are no images in the library yet." |
*
* @param {Compose_Cover_Library_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_cover_library_empty = /** @type {((inputs?: Compose_Cover_Library_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Cover_Library_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_cover_library_empty(inputs)
	if (locale === "cs") return __cs.compose_cover_library_empty(inputs)
	return __en.compose_cover_library_empty(inputs)
});
/**
* | output |
* | --- |
* | "Image from {date}" |
*
* @param {Compose_Cover_Library_ImageInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_cover_library_image = /** @type {((inputs: Compose_Cover_Library_ImageInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Cover_Library_ImageInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_cover_library_image(inputs)
	if (locale === "cs") return __cs.compose_cover_library_image(inputs)
	return __en.compose_cover_library_image(inputs)
});
/**
* | output |
* | --- |
* | "Show more" |
*
* @param {Compose_Cover_Library_MoreInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_cover_library_more = /** @type {((inputs?: Compose_Cover_Library_MoreInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Cover_Library_MoreInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_cover_library_more(inputs)
	if (locale === "cs") return __cs.compose_cover_library_more(inputs)
	return __en.compose_cover_library_more(inputs)
});
/**
* | output |
* | --- |
* | "Choose a moment" |
*
* @param {Compose_Cover_MomentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_cover_moment = /** @type {((inputs?: Compose_Cover_MomentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Cover_MomentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_cover_moment(inputs)
	if (locale === "cs") return __cs.compose_cover_moment(inputs)
	return __en.compose_cover_moment(inputs)
});
/**
* | output |
* | --- |
* | "Moment in the video" |
*
* @param {Compose_Cover_Moment_PositionInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_cover_moment_position = /** @type {((inputs?: Compose_Cover_Moment_PositionInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Cover_Moment_PositionInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_cover_moment_position(inputs)
	if (locale === "cs") return __cs.compose_cover_moment_position(inputs)
	return __en.compose_cover_moment_position(inputs)
});
/**
* | output |
* | --- |
* | "This video can't be played here, so a moment can't be chosen. Upload an image instead." |
*
* @param {Compose_Cover_Moment_UnplayableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_cover_moment_unplayable = /** @type {((inputs?: Compose_Cover_Moment_UnplayableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Cover_Moment_UnplayableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_cover_moment_unplayable(inputs)
	if (locale === "cs") return __cs.compose_cover_moment_unplayable(inputs)
	return __en.compose_cover_moment_unplayable(inputs)
});
/**
* | output |
* | --- |
* | "Use this moment" |
*
* @param {Compose_Cover_Moment_UseInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_cover_moment_use = /** @type {((inputs?: Compose_Cover_Moment_UseInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Cover_Moment_UseInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_cover_moment_use(inputs)
	if (locale === "cs") return __cs.compose_cover_moment_use(inputs)
	return __en.compose_cover_moment_use(inputs)
});
/**
* | output |
* | --- |
* | "Video for choosing the cover" |
*
* @param {Compose_Cover_Moment_VideoInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_cover_moment_video = /** @type {((inputs?: Compose_Cover_Moment_VideoInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Cover_Moment_VideoInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_cover_moment_video(inputs)
	if (locale === "cs") return __cs.compose_cover_moment_video(inputs)
	return __en.compose_cover_moment_video(inputs)
});
/**
* | output |
* | --- |
* | "Your browser can't play this file. You can choose a moment once the video is processed." |
*
* @param {Compose_Cover_Moment_WaitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_cover_moment_wait = /** @type {((inputs?: Compose_Cover_Moment_WaitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Cover_Moment_WaitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_cover_moment_wait(inputs)
	if (locale === "cs") return __cs.compose_cover_moment_wait(inputs)
	return __en.compose_cover_moment_wait(inputs)
});
/**
* | output |
* | --- |
* | "Not shown on: {channels}" |
*
* @param {Compose_Cover_Not_OnInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_cover_not_on = /** @type {((inputs: Compose_Cover_Not_OnInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Cover_Not_OnInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_cover_not_on(inputs)
	if (locale === "cs") return __cs.compose_cover_not_on(inputs)
	return __en.compose_cover_not_on(inputs)
});
/**
* | output |
* | --- |
* | "Remove the cover" |
*
* @param {Compose_Cover_RemoveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_cover_remove = /** @type {((inputs?: Compose_Cover_RemoveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Cover_RemoveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_cover_remove(inputs)
	if (locale === "cs") return __cs.compose_cover_remove(inputs)
	return __en.compose_cover_remove(inputs)
});
/**
* | output |
* | --- |
* | "This image takes the place of the damaged cover in the whole post. If it's the wrong image or it can't be uploaded, add the image again." |
*
* @param {Compose_Cover_ReplacedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_cover_replaced = /** @type {((inputs?: Compose_Cover_ReplacedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Cover_ReplacedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_cover_replaced(inputs)
	if (locale === "cs") return __cs.compose_cover_replaced(inputs)
	return __en.compose_cover_replaced(inputs)
});
/**
* | output |
* | --- |
* | "Shown on: {channels}" |
*
* @param {Compose_Cover_Shown_OnInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_cover_shown_on = /** @type {((inputs: Compose_Cover_Shown_OnInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Cover_Shown_OnInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_cover_shown_on(inputs)
	if (locale === "cs") return __cs.compose_cover_shown_on(inputs)
	return __en.compose_cover_shown_on(inputs)
});
/**
* | output |
* | --- |
* | "Upload an image" |
*
* @param {Compose_Cover_UploadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_cover_upload = /** @type {((inputs?: Compose_Cover_UploadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Cover_UploadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_cover_upload(inputs)
	if (locale === "cs") return __cs.compose_cover_upload(inputs)
	return __en.compose_cover_upload(inputs)
});
/**
* | output |
* | --- |
* | "Customize for {channel}" |
*
* @param {Compose_CustomizeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_customize = /** @type {((inputs: Compose_CustomizeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_CustomizeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_customize(inputs)
	if (locale === "cs") return __cs.compose_customize(inputs)
	return __en.compose_customize(inputs)
});
/**
* | output |
* | --- |
* | "Customized" |
*
* @param {Compose_CustomizedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_customized = /** @type {((inputs?: Compose_CustomizedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_CustomizedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_customized(inputs)
	if (locale === "cs") return __cs.compose_customized(inputs)
	return __en.compose_customized(inputs)
});
/**
* | output |
* | --- |
* | "{time} after the part before" |
*
* @param {Compose_Delay_AfterInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_delay_after = /** @type {((inputs: Compose_Delay_AfterInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Delay_AfterInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_delay_after(inputs)
	if (locale === "cs") return __cs.compose_delay_after(inputs)
	return __en.compose_delay_after(inputs)
});
/**
* | output |
* | --- |
* | "Right after the part before" |
*
* @param {Compose_Delay_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_delay_none = /** @type {((inputs?: Compose_Delay_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Delay_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_delay_none(inputs)
	if (locale === "cs") return __cs.compose_delay_none(inputs)
	return __en.compose_delay_none(inputs)
});
/**
* | output |
* | --- |
* | "Allow @everyone and @here" |
*
* @param {Compose_Discord_Ping_EveryoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_discord_ping_everyone = /** @type {((inputs?: Compose_Discord_Ping_EveryoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Discord_Ping_EveryoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_discord_ping_everyone(inputs)
	if (locale === "cs") return __cs.compose_discord_ping_everyone(inputs)
	return __en.compose_discord_ping_everyone(inputs)
});
/**
* | output |
* | --- |
* | "Send without notifications" |
*
* @param {Compose_Discord_SilentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_discord_silent = /** @type {((inputs?: Compose_Discord_SilentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Discord_SilentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_discord_silent(inputs)
	if (locale === "cs") return __cs.compose_discord_silent(inputs)
	return __en.compose_discord_silent(inputs)
});
/**
* | output |
* | --- |
* | "Canceled on: {channels}. Saving a change removes these from the post; tick one to publish to it again." |
*
* @param {Compose_Edit_Canceled_NoteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_edit_canceled_note = /** @type {((inputs: Compose_Edit_Canceled_NoteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Edit_Canceled_NoteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_edit_canceled_note(inputs)
	if (locale === "cs") return __cs.compose_edit_canceled_note(inputs)
	return __en.compose_edit_canceled_note(inputs)
});
/**
* | output |
* | --- |
* | "Saving takes the next free slots in each channel's queue." |
*
* @param {Compose_Edit_Queue_NoteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_edit_queue_note = /** @type {((inputs?: Compose_Edit_Queue_NoteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Edit_Queue_NoteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_edit_queue_note(inputs)
	if (locale === "cs") return __cs.compose_edit_queue_note(inputs)
	return __en.compose_edit_queue_note(inputs)
});
/**
* | output |
* | --- |
* | "Saving changed content withdraws the open approval request." |
*
* @param {Compose_Edit_Review_NoteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_edit_review_note = /** @type {((inputs?: Compose_Edit_Review_NoteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Edit_Review_NoteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_edit_review_note(inputs)
	if (locale === "cs") return __cs.compose_edit_review_note(inputs)
	return __en.compose_edit_review_note(inputs)
});
/**
* | output |
* | --- |
* | "The series schedules this draft at that time." |
*
* @param {Compose_Edit_Series_NoteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_edit_series_note = /** @type {((inputs?: Compose_Edit_Series_NoteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Edit_Series_NoteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_edit_series_note(inputs)
	if (locale === "cs") return __cs.compose_edit_series_note(inputs)
	return __en.compose_edit_series_note(inputs)
});
/**
* | output |
* | --- |
* | "Keeping this as a draft skips this occurrence of the series." |
*
* @param {Compose_Edit_Series_SkipInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_edit_series_skip = /** @type {((inputs?: Compose_Edit_Series_SkipInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Edit_Series_SkipInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_edit_series_skip(inputs)
	if (locale === "cs") return __cs.compose_edit_series_skip(inputs)
	return __en.compose_edit_series_skip(inputs)
});
/**
* | output |
* | --- |
* | "Image {position} is already marked as AI-generated in this workspace, and the mark can't be removed yet. Tick “Image {position} is AI-generated” to post it, ..." |
*
* @param {Compose_Error_Ai_MarkedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_error_ai_marked = /** @type {((inputs: Compose_Error_Ai_MarkedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Error_Ai_MarkedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_error_ai_marked(inputs)
	if (locale === "cs") return __cs.compose_error_ai_marked(inputs)
	return __en.compose_error_ai_marked(inputs)
});
/**
* | output |
* | --- |
* | "This post needs an approval before it can be scheduled." |
*
* @param {Compose_Error_Approval_RequiredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_error_approval_required = /** @type {((inputs?: Compose_Error_Approval_RequiredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Error_Approval_RequiredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_error_approval_required(inputs)
	if (locale === "cs") return __cs.compose_error_approval_required(inputs)
	return __en.compose_error_approval_required(inputs)
});
/**
* | output |
* | --- |
* | "Choose a Pinterest board for {channel}." |
*
* @param {Compose_Error_Board_MissingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_error_board_missing = /** @type {((inputs: Compose_Error_Board_MissingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Error_Board_MissingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_error_board_missing(inputs)
	if (locale === "cs") return __cs.compose_error_board_missing(inputs)
	return __en.compose_error_board_missing(inputs)
});
/**
* | output |
* | --- |
* | "This post can't be saved because a channel it goes to is no longer available: {channels}." |
*
* @param {Compose_Error_Channel_GoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_error_channel_gone = /** @type {((inputs: Compose_Error_Channel_GoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Error_Channel_GoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_error_channel_gone(inputs)
	if (locale === "cs") return __cs.compose_error_channel_gone(inputs)
	return __en.compose_error_channel_gone(inputs)
});
/**
* | output |
* | --- |
* | "The cover is already marked as AI-generated in this workspace, and the mark can't be removed yet. Tick “The cover is AI-generated” to post it, or use a diffe..." |
*
* @param {Compose_Error_Cover_Ai_MarkedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_error_cover_ai_marked = /** @type {((inputs?: Compose_Error_Cover_Ai_MarkedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Error_Cover_Ai_MarkedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_error_cover_ai_marked(inputs)
	if (locale === "cs") return __cs.compose_error_cover_ai_marked(inputs)
	return __en.compose_error_cover_ai_marked(inputs)
});
/**
* | output |
* | --- |
* | "The cover couldn't be uploaded." |
*
* @param {Compose_Error_Cover_UploadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_error_cover_upload = /** @type {((inputs?: Compose_Error_Cover_UploadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Error_Cover_UploadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_error_cover_upload(inputs)
	if (locale === "cs") return __cs.compose_error_cover_upload(inputs)
	return __en.compose_error_cover_upload(inputs)
});
/**
* | output |
* | --- |
* | "The cover for {channel} couldn't be uploaded." |
*
* @param {Compose_Error_Cover_Upload_ChannelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_error_cover_upload_channel = /** @type {((inputs: Compose_Error_Cover_Upload_ChannelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Error_Cover_Upload_ChannelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_error_cover_upload_channel(inputs)
	if (locale === "cs") return __cs.compose_error_cover_upload_channel(inputs)
	return __en.compose_error_cover_upload_channel(inputs)
});
/**
* | output |
* | --- |
* | "Write some text, or add an image or a video." |
*
* @param {Compose_Error_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_error_empty = /** @type {((inputs?: Compose_Error_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Error_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_error_empty(inputs)
	if (locale === "cs") return __cs.compose_error_empty(inputs)
	return __en.compose_error_empty(inputs)
});
/**
* | output |
* | --- |
* | "Write some text, or add an image or a video for {channel}." |
*
* @param {Compose_Error_Empty_ChannelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_error_empty_channel = /** @type {((inputs: Compose_Error_Empty_ChannelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Error_Empty_ChannelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_error_empty_channel(inputs)
	if (locale === "cs") return __cs.compose_error_empty_channel(inputs)
	return __en.compose_error_empty_channel(inputs)
});
/**
* | output |
* | --- |
* | "The post can't go out yet. Fix the following and try again:" |
*
* @param {Compose_Error_FixInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_error_fix = /** @type {((inputs?: Compose_Error_FixInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Error_FixInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_error_fix(inputs)
	if (locale === "cs") return __cs.compose_error_fix(inputs)
	return __en.compose_error_fix(inputs)
});
/**
* | output |
* | --- |
* | "Image {position} is the same file as image {first}. Remove one of them or add another file." |
*
* @param {Compose_Error_Image_TwiceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_error_image_twice = /** @type {((inputs: Compose_Error_Image_TwiceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Error_Image_TwiceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_error_image_twice(inputs)
	if (locale === "cs") return __cs.compose_error_image_twice(inputs)
	return __en.compose_error_image_twice(inputs)
});
/**
* | output |
* | --- |
* | "Pick at least one channel." |
*
* @param {Compose_Error_No_ChannelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_error_no_channel = /** @type {((inputs?: Compose_Error_No_ChannelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Error_No_ChannelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_error_no_channel(inputs)
	if (locale === "cs") return __cs.compose_error_no_channel(inputs)
	return __en.compose_error_no_channel(inputs)
});
/**
* | output |
* | --- |
* | "The post is now a draft. Saving again continues from there." |
*
* @param {Compose_Error_Now_DraftInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_error_now_draft = /** @type {((inputs?: Compose_Error_Now_DraftInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Error_Now_DraftInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_error_now_draft(inputs)
	if (locale === "cs") return __cs.compose_error_now_draft(inputs)
	return __en.compose_error_now_draft(inputs)
});
/**
* | output |
* | --- |
* | "This post changed after you opened it. Reload it to see the latest version; your edits here will be lost." |
*
* @param {Compose_Error_Post_ChangedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_error_post_changed = /** @type {((inputs?: Compose_Error_Post_ChangedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Error_Post_ChangedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_error_post_changed(inputs)
	if (locale === "cs") return __cs.compose_error_post_changed(inputs)
	return __en.compose_error_post_changed(inputs)
});
/**
* | output |
* | --- |
* | "The post was saved, but its tags weren't. Saving again tries once more." |
*
* @param {Compose_Error_TagsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_error_tags = /** @type {((inputs?: Compose_Error_TagsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Error_TagsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_error_tags(inputs)
	if (locale === "cs") return __cs.compose_error_tags(inputs)
	return __en.compose_error_tags(inputs)
});
/**
* | output |
* | --- |
* | "The tags weren't saved, so nothing else in this save changed. Saving again tries once more." |
*
* @param {Compose_Error_Tags_OpenedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_error_tags_opened = /** @type {((inputs?: Compose_Error_Tags_OpenedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Error_Tags_OpenedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_error_tags_opened(inputs)
	if (locale === "cs") return __cs.compose_error_tags_opened(inputs)
	return __en.compose_error_tags_opened(inputs)
});
/**
* | output |
* | --- |
* | "The post was saved as a draft, but its tags weren't, so it isn't scheduled yet. Saving again finishes it." |
*
* @param {Compose_Error_Tags_UnscheduledInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_error_tags_unscheduled = /** @type {((inputs?: Compose_Error_Tags_UnscheduledInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Error_Tags_UnscheduledInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_error_tags_unscheduled(inputs)
	if (locale === "cs") return __cs.compose_error_tags_unscheduled(inputs)
	return __en.compose_error_tags_unscheduled(inputs)
});
/**
* | output |
* | --- |
* | "Add a {network} title for {channel}." |
*
* @param {Compose_Error_Title_MissingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_error_title_missing = /** @type {((inputs: Compose_Error_Title_MissingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Error_Title_MissingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_error_title_missing(inputs)
	if (locale === "cs") return __cs.compose_error_title_missing(inputs)
	return __en.compose_error_title_missing(inputs)
});
/**
* | output |
* | --- |
* | "Image {position} couldn't be uploaded." |
*
* @param {Compose_Error_UploadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_error_upload = /** @type {((inputs: Compose_Error_UploadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Error_UploadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_error_upload(inputs)
	if (locale === "cs") return __cs.compose_error_upload(inputs)
	return __en.compose_error_upload(inputs)
});
/**
* | output |
* | --- |
* | "Image {position} for {channel} couldn't be uploaded." |
*
* @param {Compose_Error_Upload_ChannelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_error_upload_channel = /** @type {((inputs: Compose_Error_Upload_ChannelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Error_Upload_ChannelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_error_upload_channel(inputs)
	if (locale === "cs") return __cs.compose_error_upload_channel(inputs)
	return __en.compose_error_upload_channel(inputs)
});
/**
* | output |
* | --- |
* | "Add the channels of group {name}" |
*
* @param {Compose_Group_Add_OfInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_group_add_of = /** @type {((inputs: Compose_Group_Add_OfInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Group_Add_OfInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_group_add_of(inputs)
	if (locale === "cs") return __cs.compose_group_add_of(inputs)
	return __en.compose_group_add_of(inputs)
});
/**
* | output |
* | --- |
* | "Add a group" |
*
* @param {Compose_GroupsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_groups = /** @type {((inputs?: Compose_GroupsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_GroupsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_groups(inputs)
	if (locale === "cs") return __cs.compose_groups(inputs)
	return __en.compose_groups(inputs)
});
/**
* | output |
* | --- |
* | "Add the image again" |
*
* @param {Compose_Image_AgainInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_image_again = /** @type {((inputs?: Compose_Image_AgainInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Image_AgainInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_image_again(inputs)
	if (locale === "cs") return __cs.compose_image_again(inputs)
	return __en.compose_image_again(inputs)
});
/**
* | output |
* | --- |
* | "AI-generated" |
*
* @param {Compose_Image_AiInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_image_ai = /** @type {((inputs?: Compose_Image_AiInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Image_AiInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_image_ai(inputs)
	if (locale === "cs") return __cs.compose_image_ai(inputs)
	return __en.compose_image_ai(inputs)
});
/**
* | output |
* | --- |
* | "{name}: only JPEG, PNG and WebP images can be added." |
*
* @param {Compose_Image_Bad_TypeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_image_bad_type = /** @type {((inputs: Compose_Image_Bad_TypeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Image_Bad_TypeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_image_bad_type(inputs)
	if (locale === "cs") return __cs.compose_image_bad_type(inputs)
	return __en.compose_image_bad_type(inputs)
});
/**
* | output |
* | --- |
* | "The stored file of this image is damaged or missing. You can save the draft as it is. To publish it, add the image again. The same file puts it back in every..." |
*
* @param {Compose_Image_DamagedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_image_damaged = /** @type {((inputs?: Compose_Image_DamagedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Image_DamagedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_image_damaged(inputs)
	if (locale === "cs") return __cs.compose_image_damaged(inputs)
	return __en.compose_image_damaged(inputs)
});
/**
* | output |
* | --- |
* | "Details of image {position}" |
*
* @param {Compose_Image_DetailsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_image_details = /** @type {((inputs: Compose_Image_DetailsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Image_DetailsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_image_details(inputs)
	if (locale === "cs") return __cs.compose_image_details(inputs)
	return __en.compose_image_details(inputs)
});
/**
* | output |
* | --- |
* | "Move image {position} later" |
*
* @param {Compose_Image_Move_DownInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_image_move_down = /** @type {((inputs: Compose_Image_Move_DownInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Image_Move_DownInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_image_move_down(inputs)
	if (locale === "cs") return __cs.compose_image_move_down(inputs)
	return __en.compose_image_move_down(inputs)
});
/**
* | output |
* | --- |
* | "Move image {position} earlier" |
*
* @param {Compose_Image_Move_UpInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_image_move_up = /** @type {((inputs: Compose_Image_Move_UpInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Image_Move_UpInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_image_move_up(inputs)
	if (locale === "cs") return __cs.compose_image_move_up(inputs)
	return __en.compose_image_move_up(inputs)
});
/**
* | output |
* | --- |
* | "no alt text" |
*
* @param {Compose_Image_No_AltInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_image_no_alt = /** @type {((inputs?: Compose_Image_No_AltInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Image_No_AltInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_image_no_alt(inputs)
	if (locale === "cs") return __cs.compose_image_no_alt(inputs)
	return __en.compose_image_no_alt(inputs)
});
/**
* | output |
* | --- |
* | "Image {position}" |
*
* @param {Compose_Image_PositionInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_image_position = /** @type {((inputs: Compose_Image_PositionInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Image_PositionInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_image_position(inputs)
	if (locale === "cs") return __cs.compose_image_position(inputs)
	return __en.compose_image_position(inputs)
});
/**
* | output |
* | --- |
* | "This file takes the place of the damaged one in the whole post. If it's the wrong file or it can't be uploaded, add the image again." |
*
* @param {Compose_Image_ReplacedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_image_replaced = /** @type {((inputs?: Compose_Image_ReplacedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Image_ReplacedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_image_replaced(inputs)
	if (locale === "cs") return __cs.compose_image_replaced(inputs)
	return __en.compose_image_replaced(inputs)
});
/**
* | output |
* | --- |
* | "{name}: the file is larger than {max}." |
*
* @param {Compose_Image_Too_BigInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_image_too_big = /** @type {((inputs: Compose_Image_Too_BigInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Image_Too_BigInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_image_too_big(inputs)
	if (locale === "cs") return __cs.compose_image_too_big(inputs)
	return __en.compose_image_too_big(inputs)
});
/**
* | output |
* | --- |
* | "Add images or a video" |
*
* @param {Compose_Images_AddInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_images_add = /** @type {((inputs?: Compose_Images_AddInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Images_AddInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_images_add(inputs)
	if (locale === "cs") return __cs.compose_images_add(inputs)
	return __en.compose_images_add(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "Up to {count} image: JPEG, PNG or WebP, at most {max} each." |
* | * | "Up to {count} images: JPEG, PNG or WebP, at most {max} each." |
*
* @param {Compose_Images_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_images_hint = /** @type {((inputs: Compose_Images_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Images_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_images_hint(inputs)
	if (locale === "cs") return __cs.compose_images_hint(inputs)
	return __en.compose_images_hint(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "A post can have at most {count} image." |
* | * | "A post can have at most {count} images." |
*
* @param {Compose_Images_LimitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_images_limit = /** @type {((inputs: Compose_Images_LimitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Images_LimitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_images_limit(inputs)
	if (locale === "cs") return __cs.compose_images_limit(inputs)
	return __en.compose_images_limit(inputs)
});
/**
* | output |
* | --- |
* | "Images and video" |
*
* @param {Compose_Images_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_images_title = /** @type {((inputs?: Compose_Images_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Images_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_images_title(inputs)
	if (locale === "cs") return __cs.compose_images_title(inputs)
	return __en.compose_images_title(inputs)
});
/**
* | output |
* | --- |
* | "Uses the content from All channels." |
*
* @param {Compose_InheritsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_inherits = /** @type {((inputs?: Compose_InheritsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_InheritsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_inherits(inputs)
	if (locale === "cs") return __cs.compose_inherits(inputs)
	return __en.compose_inherits(inputs)
});
/**
* | output |
* | --- |
* | "Insert" |
*
* @param {Compose_InsertInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_insert = /** @type {((inputs?: Compose_InsertInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_InsertInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_insert(inputs)
	if (locale === "cs") return __cs.compose_insert(inputs)
	return __en.compose_insert(inputs)
});
/**
* | output |
* | --- |
* | "Insert saved text" |
*
* @param {Compose_Insert_Saved_TextInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_insert_saved_text = /** @type {((inputs?: Compose_Insert_Saved_TextInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Insert_Saved_TextInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_insert_saved_text(inputs)
	if (locale === "cs") return __cs.compose_insert_saved_text(inputs)
	return __en.compose_insert_saved_text(inputs)
});
/**
* | output |
* | --- |
* | "The group you picked this channel through has changed, so the channel now counts as picked by hand." |
*
* @param {Compose_Issue_Group_ChangedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_issue_group_changed = /** @type {((inputs?: Compose_Issue_Group_ChangedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Issue_Group_ChangedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_issue_group_changed(inputs)
	if (locale === "cs") return __cs.compose_issue_group_changed(inputs)
	return __en.compose_issue_group_changed(inputs)
});
/**
* | output |
* | --- |
* | "The cover can't be taken out of the video, because the video's file is damaged or no longer stored. Remove the cover, use an image, or add the video again an..." |
*
* @param {Compose_Issue_Moment_GoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_issue_moment_gone = /** @type {((inputs?: Compose_Issue_Moment_GoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Issue_Moment_GoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_issue_moment_gone(inputs)
	if (locale === "cs") return __cs.compose_issue_moment_gone(inputs)
	return __en.compose_issue_moment_gone(inputs)
});
/**
* | output |
* | --- |
* | "Keep as draft" |
*
* @param {Compose_Keep_DraftInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_keep_draft = /** @type {((inputs?: Compose_Keep_DraftInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Keep_DraftInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_keep_draft(inputs)
	if (locale === "cs") return __cs.compose_keep_draft(inputs)
	return __en.compose_keep_draft(inputs)
});
/**
* | output |
* | --- |
* | "{channel} will publish the main post only." |
*
* @param {Compose_Main_OnlyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_main_only = /** @type {((inputs: Compose_Main_OnlyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Main_OnlyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_main_only(inputs)
	if (locale === "cs") return __cs.compose_main_only(inputs)
	return __en.compose_main_only(inputs)
});
/**
* | output |
* | --- |
* | "A post can have images or one video, not both." |
*
* @param {Compose_Media_ExclusiveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_media_exclusive = /** @type {((inputs?: Compose_Media_ExclusiveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Media_ExclusiveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_media_exclusive(inputs)
	if (locale === "cs") return __cs.compose_media_exclusive(inputs)
	return __en.compose_media_exclusive(inputs)
});
/**
* | output |
* | --- |
* | "No channels are connected yet." |
*
* @param {Compose_No_ChannelsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_no_channels = /** @type {((inputs?: Compose_No_ChannelsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_No_ChannelsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_no_channels(inputs)
	if (locale === "cs") return __cs.compose_no_channels(inputs)
	return __en.compose_no_channels(inputs)
});
/**
* | output |
* | --- |
* | "Stays a draft" |
*
* @param {Compose_Out_DraftInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_out_draft = /** @type {((inputs?: Compose_Out_DraftInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Out_DraftInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_out_draft(inputs)
	if (locale === "cs") return __cs.compose_out_draft(inputs)
	return __en.compose_out_draft(inputs)
});
/**
* | output |
* | --- |
* | "Goes out" |
*
* @param {Compose_Out_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_out_label = /** @type {((inputs?: Compose_Out_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Out_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_out_label(inputs)
	if (locale === "cs") return __cs.compose_out_label(inputs)
	return __en.compose_out_label(inputs)
});
/**
* | output |
* | --- |
* | "right away" |
*
* @param {Compose_Out_NowInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_out_now = /** @type {((inputs?: Compose_Out_NowInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Out_NowInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_out_now(inputs)
	if (locale === "cs") return __cs.compose_out_now(inputs)
	return __en.compose_out_now(inputs)
});
/**
* | output |
* | --- |
* | "in the next free slot" |
*
* @param {Compose_Out_QueueInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_out_queue = /** @type {((inputs?: Compose_Out_QueueInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Out_QueueInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_out_queue(inputs)
	if (locale === "cs") return __cs.compose_out_queue(inputs)
	return __en.compose_out_queue(inputs)
});
/**
* | output |
* | --- |
* | "Asks for approval for" |
*
* @param {Compose_Out_RequestInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_out_request = /** @type {((inputs?: Compose_Out_RequestInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Out_RequestInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_out_request(inputs)
	if (locale === "cs") return __cs.compose_out_request(inputs)
	return __en.compose_out_request(inputs)
});
/**
* | output |
* | --- |
* | "Asks for approval without a time" |
*
* @param {Compose_Out_Request_UntimedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_out_request_untimed = /** @type {((inputs?: Compose_Out_Request_UntimedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Out_Request_UntimedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_out_request_untimed(inputs)
	if (locale === "cs") return __cs.compose_out_request_untimed(inputs)
	return __en.compose_out_request_untimed(inputs)
});
/**
* | output |
* | --- |
* | "No time picked yet" |
*
* @param {Compose_Out_UnsetInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_out_unset = /** @type {((inputs?: Compose_Out_UnsetInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Out_UnsetInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_out_unset(inputs)
	if (locale === "cs") return __cs.compose_out_unset(inputs)
	return __en.compose_out_unset(inputs)
});
/**
* | output |
* | --- |
* | "Board" |
*
* @param {Compose_Pinterest_BoardInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_pinterest_board = /** @type {((inputs?: Compose_Pinterest_BoardInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Pinterest_BoardInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_pinterest_board(inputs)
	if (locale === "cs") return __cs.compose_pinterest_board(inputs)
	return __en.compose_pinterest_board(inputs)
});
/**
* | output |
* | --- |
* | "Choose a board" |
*
* @param {Compose_Pinterest_Board_PickInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_pinterest_board_pick = /** @type {((inputs?: Compose_Pinterest_Board_PickInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Pinterest_Board_PickInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_pinterest_board_pick(inputs)
	if (locale === "cs") return __cs.compose_pinterest_board_pick(inputs)
	return __en.compose_pinterest_board_pick(inputs)
});
/**
* | output |
* | --- |
* | "Link" |
*
* @param {Compose_Pinterest_LinkInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_pinterest_link = /** @type {((inputs?: Compose_Pinterest_LinkInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Pinterest_LinkInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_pinterest_link(inputs)
	if (locale === "cs") return __cs.compose_pinterest_link(inputs)
	return __en.compose_pinterest_link(inputs)
});
/**
* | output |
* | --- |
* | "Use a full link that starts with https://." |
*
* @param {Compose_Pinterest_Link_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_pinterest_link_invalid = /** @type {((inputs?: Compose_Pinterest_Link_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Pinterest_Link_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_pinterest_link_invalid(inputs)
	if (locale === "cs") return __cs.compose_pinterest_link_invalid(inputs)
	return __en.compose_pinterest_link_invalid(inputs)
});
/**
* | output |
* | --- |
* | "The link is too long." |
*
* @param {Compose_Pinterest_Link_Too_LongInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_pinterest_link_too_long = /** @type {((inputs?: Compose_Pinterest_Link_Too_LongInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Pinterest_Link_Too_LongInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_pinterest_link_too_long(inputs)
	if (locale === "cs") return __cs.compose_pinterest_link_too_long(inputs)
	return __en.compose_pinterest_link_too_long(inputs)
});
/**
* | output |
* | --- |
* | "This account has no public boards. Create one on Pinterest, then connect the channel again." |
*
* @param {Compose_Pinterest_No_BoardsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_pinterest_no_boards = /** @type {((inputs?: Compose_Pinterest_No_BoardsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Pinterest_No_BoardsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_pinterest_no_boards(inputs)
	if (locale === "cs") return __cs.compose_pinterest_no_boards(inputs)
	return __en.compose_pinterest_no_boards(inputs)
});
/**
* | output |
* | --- |
* | "Optional" |
*
* @param {Compose_Pinterest_OptionalInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_pinterest_optional = /** @type {((inputs?: Compose_Pinterest_OptionalInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Pinterest_OptionalInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_pinterest_optional(inputs)
	if (locale === "cs") return __cs.compose_pinterest_optional(inputs)
	return __en.compose_pinterest_optional(inputs)
});
/**
* | output |
* | --- |
* | "Required" |
*
* @param {Compose_Pinterest_RequiredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_pinterest_required = /** @type {((inputs?: Compose_Pinterest_RequiredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Pinterest_RequiredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_pinterest_required(inputs)
	if (locale === "cs") return __cs.compose_pinterest_required(inputs)
	return __en.compose_pinterest_required(inputs)
});
/**
* | output |
* | --- |
* | "Title" |
*
* @param {Compose_Pinterest_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_pinterest_title = /** @type {((inputs?: Compose_Pinterest_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Pinterest_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_pinterest_title(inputs)
	if (locale === "cs") return __cs.compose_pinterest_title(inputs)
	return __en.compose_pinterest_title(inputs)
});
/**
* | output |
* | --- |
* | "{count} / {max}" |
*
* @param {Compose_Pinterest_Title_CountInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_pinterest_title_count = /** @type {((inputs: Compose_Pinterest_Title_CountInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Pinterest_Title_CountInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_pinterest_title_count(inputs)
	if (locale === "cs") return __cs.compose_pinterest_title_count(inputs)
	return __en.compose_pinterest_title_count(inputs)
});
/**
* | output |
* | --- |
* | "The title is too long." |
*
* @param {Compose_Pinterest_Title_Too_LongInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_pinterest_title_too_long = /** @type {((inputs?: Compose_Pinterest_Title_Too_LongInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Pinterest_Title_Too_LongInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_pinterest_title_too_long(inputs)
	if (locale === "cs") return __cs.compose_pinterest_title_too_long(inputs)
	return __en.compose_pinterest_title_too_long(inputs)
});
/**
* | output |
* | --- |
* | "Channel in the preview" |
*
* @param {Compose_Preview_ChannelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_preview_channel = /** @type {((inputs?: Compose_Preview_ChannelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Preview_ChannelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_preview_channel(inputs)
	if (locale === "cs") return __cs.compose_preview_channel(inputs)
	return __en.compose_preview_channel(inputs)
});
/**
* | output |
* | --- |
* | "Nothing to preview yet." |
*
* @param {Compose_Preview_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_preview_empty = /** @type {((inputs?: Compose_Preview_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Preview_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_preview_empty(inputs)
	if (locale === "cs") return __cs.compose_preview_empty(inputs)
	return __en.compose_preview_empty(inputs)
});
/**
* | output |
* | --- |
* | "This post can't be edited because it goes to the same channel twice." |
*
* @param {Compose_Refused_Channel_TwiceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_refused_channel_twice = /** @type {((inputs?: Compose_Refused_Channel_TwiceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Refused_Channel_TwiceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_refused_channel_twice(inputs)
	if (locale === "cs") return __cs.compose_refused_channel_twice(inputs)
	return __en.compose_refused_channel_twice(inputs)
});
/**
* | output |
* | --- |
* | "This post can't be edited because one of its channels isn't available." |
*
* @param {Compose_Refused_Channel_UnavailableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_refused_channel_unavailable = /** @type {((inputs?: Compose_Refused_Channel_UnavailableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Refused_Channel_UnavailableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_refused_channel_unavailable(inputs)
	if (locale === "cs") return __cs.compose_refused_channel_unavailable(inputs)
	return __en.compose_refused_channel_unavailable(inputs)
});
/**
* | output |
* | --- |
* | "This post can't be edited because its items are in an order the composer can't show." |
*
* @param {Compose_Refused_Item_OrderInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_refused_item_order = /** @type {((inputs?: Compose_Refused_Item_OrderInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Refused_Item_OrderInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_refused_item_order(inputs)
	if (locale === "cs") return __cs.compose_refused_item_order(inputs)
	return __en.compose_refused_item_order(inputs)
});
/**
* | output |
* | --- |
* | "This post can't be edited because it has more than one video." |
*
* @param {Compose_Refused_Many_VideosInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_refused_many_videos = /** @type {((inputs?: Compose_Refused_Many_VideosInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Refused_Many_VideosInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_refused_many_videos(inputs)
	if (locale === "cs") return __cs.compose_refused_many_videos(inputs)
	return __en.compose_refused_many_videos(inputs)
});
/**
* | output |
* | --- |
* | "This post can't be edited because some of its media isn't available." |
*
* @param {Compose_Refused_Media_UnavailableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_refused_media_unavailable = /** @type {((inputs?: Compose_Refused_Media_UnavailableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Refused_Media_UnavailableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_refused_media_unavailable(inputs)
	if (locale === "cs") return __cs.compose_refused_media_unavailable(inputs)
	return __en.compose_refused_media_unavailable(inputs)
});
/**
* | output |
* | --- |
* | "This post can't be edited because it has images next to a video." |
*
* @param {Compose_Refused_Mixed_MediaInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_refused_mixed_media = /** @type {((inputs?: Compose_Refused_Mixed_MediaInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Refused_Mixed_MediaInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_refused_mixed_media(inputs)
	if (locale === "cs") return __cs.compose_refused_mixed_media(inputs)
	return __en.compose_refused_mixed_media(inputs)
});
/**
* | output |
* | --- |
* | "This post can't be edited because a canceled destination is already live in part." |
*
* @param {Compose_Refused_Part_LiveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_refused_part_live = /** @type {((inputs?: Compose_Refused_Part_LiveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Refused_Part_LiveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_refused_part_live(inputs)
	if (locale === "cs") return __cs.compose_refused_part_live(inputs)
	return __en.compose_refused_part_live(inputs)
});
/**
* | output |
* | --- |
* | "This post can't be edited because its publish type isn't the one the composer would choose." |
*
* @param {Compose_Refused_Publish_TypeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_refused_publish_type = /** @type {((inputs?: Compose_Refused_Publish_TypeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Refused_Publish_TypeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_refused_publish_type(inputs)
	if (locale === "cs") return __cs.compose_refused_publish_type(inputs)
	return __en.compose_refused_publish_type(inputs)
});
/**
* | output |
* | --- |
* | "This post can't be edited because it uses the same media twice." |
*
* @param {Compose_Refused_Repeated_MediaInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_refused_repeated_media = /** @type {((inputs?: Compose_Refused_Repeated_MediaInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Refused_Repeated_MediaInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_refused_repeated_media(inputs)
	if (locale === "cs") return __cs.compose_refused_repeated_media(inputs)
	return __en.compose_refused_repeated_media(inputs)
});
/**
* | output |
* | --- |
* | "This post can't be edited because a reply or comment has media." |
*
* @param {Compose_Refused_Reply_MediaInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_refused_reply_media = /** @type {((inputs?: Compose_Refused_Reply_MediaInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Refused_Reply_MediaInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_refused_reply_media(inputs)
	if (locale === "cs") return __cs.compose_refused_reply_media(inputs)
	return __en.compose_refused_reply_media(inputs)
});
/**
* | output |
* | --- |
* | "This post can't be edited because its text has formatting the composer can't show." |
*
* @param {Compose_Refused_Rich_ContentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_refused_rich_content = /** @type {((inputs?: Compose_Refused_Rich_ContentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Refused_Rich_ContentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_refused_rich_content(inputs)
	if (locale === "cs") return __cs.compose_refused_rich_content(inputs)
	return __en.compose_refused_rich_content(inputs)
});
/**
* | output |
* | --- |
* | "Reload the post" |
*
* @param {Compose_Reload_PostInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_reload_post = /** @type {((inputs?: Compose_Reload_PostInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Reload_PostInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_reload_post(inputs)
	if (locale === "cs") return __cs.compose_reload_post(inputs)
	return __en.compose_reload_post(inputs)
});
/**
* | output |
* | --- |
* | "Remove first comment" |
*
* @param {Compose_Remove_CommentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_remove_comment = /** @type {((inputs?: Compose_Remove_CommentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Remove_CommentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_remove_comment(inputs)
	if (locale === "cs") return __cs.compose_remove_comment(inputs)
	return __en.compose_remove_comment(inputs)
});
/**
* | output |
* | --- |
* | "Remove reply {position}" |
*
* @param {Compose_Remove_ReplyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_remove_reply = /** @type {((inputs: Compose_Remove_ReplyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Remove_ReplyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_remove_reply(inputs)
	if (locale === "cs") return __cs.compose_remove_reply(inputs)
	return __en.compose_remove_reply(inputs)
});
/**
* | output |
* | --- |
* | "Delay of reply {position}" |
*
* @param {Compose_Reply_DelayInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_reply_delay = /** @type {((inputs: Compose_Reply_DelayInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Reply_DelayInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_reply_delay(inputs)
	if (locale === "cs") return __cs.compose_reply_delay(inputs)
	return __en.compose_reply_delay(inputs)
});
/**
* | output |
* | --- |
* | "Reply {position}" |
*
* @param {Compose_Reply_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_reply_label = /** @type {((inputs: Compose_Reply_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Reply_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_reply_label(inputs)
	if (locale === "cs") return __cs.compose_reply_label(inputs)
	return __en.compose_reply_label(inputs)
});
/**
* | output |
* | --- |
* | "The image couldn't be added. It may have been deleted." |
*
* @param {Compose_Start_Image_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_start_image_failed = /** @type {((inputs?: Compose_Start_Image_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Start_Image_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_start_image_failed(inputs)
	if (locale === "cs") return __cs.compose_start_image_failed(inputs)
	return __en.compose_start_image_failed(inputs)
});
/**
* | output |
* | --- |
* | "Replace your text with the starter text of group {name}?" |
*
* @param {Compose_Starter_AskInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_starter_ask = /** @type {((inputs: Compose_Starter_AskInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Starter_AskInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_starter_ask(inputs)
	if (locale === "cs") return __cs.compose_starter_ask(inputs)
	return __en.compose_starter_ask(inputs)
});
/**
* | output |
* | --- |
* | "The starter text of group {name} couldn't be loaded." |
*
* @param {Compose_Starter_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_starter_failed = /** @type {((inputs: Compose_Starter_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Starter_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_starter_failed(inputs)
	if (locale === "cs") return __cs.compose_starter_failed(inputs)
	return __en.compose_starter_failed(inputs)
});
/**
* | output |
* | --- |
* | "The starter text of group {name} is filled in." |
*
* @param {Compose_Starter_FilledInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_starter_filled = /** @type {((inputs: Compose_Starter_FilledInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Starter_FilledInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_starter_filled(inputs)
	if (locale === "cs") return __cs.compose_starter_filled(inputs)
	return __en.compose_starter_filled(inputs)
});
/**
* | output |
* | --- |
* | "Keep my text" |
*
* @param {Compose_Starter_KeepInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_starter_keep = /** @type {((inputs?: Compose_Starter_KeepInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Starter_KeepInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_starter_keep(inputs)
	if (locale === "cs") return __cs.compose_starter_keep(inputs)
	return __en.compose_starter_keep(inputs)
});
/**
* | output |
* | --- |
* | "Replace" |
*
* @param {Compose_Starter_ReplaceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_starter_replace = /** @type {((inputs?: Compose_Starter_ReplaceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Starter_ReplaceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_starter_replace(inputs)
	if (locale === "cs") return __cs.compose_starter_replace(inputs)
	return __en.compose_starter_replace(inputs)
});
/**
* | output |
* | --- |
* | "All channels" |
*
* @param {Compose_Tab_AllInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_tab_all = /** @type {((inputs?: Compose_Tab_AllInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Tab_AllInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_tab_all(inputs)
	if (locale === "cs") return __cs.compose_tab_all(inputs)
	return __en.compose_tab_all(inputs)
});
/**
* | output |
* | --- |
* | "has problems" |
*
* @param {Compose_Tab_ProblemsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_tab_problems = /** @type {((inputs?: Compose_Tab_ProblemsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Tab_ProblemsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_tab_problems(inputs)
	if (locale === "cs") return __cs.compose_tab_problems(inputs)
	return __en.compose_tab_problems(inputs)
});
/**
* | output |
* | --- |
* | "Content for each channel" |
*
* @param {Compose_Tabs_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_tabs_label = /** @type {((inputs?: Compose_Tabs_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Tabs_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_tabs_label(inputs)
	if (locale === "cs") return __cs.compose_tabs_label(inputs)
	return __en.compose_tabs_label(inputs)
});
/**
* | output |
* | --- |
* | "Text" |
*
* @param {Compose_Text_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_text_label = /** @type {((inputs?: Compose_Text_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Text_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_text_label(inputs)
	if (locale === "cs") return __cs.compose_text_label(inputs)
	return __en.compose_text_label(inputs)
});
/**
* | output |
* | --- |
* | "What do you want to say?" |
*
* @param {Compose_Text_PlaceholderInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_text_placeholder = /** @type {((inputs?: Compose_Text_PlaceholderInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Text_PlaceholderInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_text_placeholder(inputs)
	if (locale === "cs") return __cs.compose_text_placeholder(inputs)
	return __en.compose_text_placeholder(inputs)
});
/**
* | output |
* | --- |
* | "New post" |
*
* @param {Compose_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_title = /** @type {((inputs?: Compose_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_title(inputs)
	if (locale === "cs") return __cs.compose_title(inputs)
	return __en.compose_title(inputs)
});
/**
* | output |
* | --- |
* | "Use the content from All channels" |
*
* @param {Compose_Use_DefaultInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_use_default = /** @type {((inputs?: Compose_Use_DefaultInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Use_DefaultInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_use_default(inputs)
	if (locale === "cs") return __cs.compose_use_default(inputs)
	return __en.compose_use_default(inputs)
});
/**
* | output |
* | --- |
* | "Add the video again" |
*
* @param {Compose_Video_AgainInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_again = /** @type {((inputs?: Compose_Video_AgainInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_AgainInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_again(inputs)
	if (locale === "cs") return __cs.compose_video_again(inputs)
	return __en.compose_video_again(inputs)
});
/**
* | output |
* | --- |
* | "The video is AI-generated" |
*
* @param {Compose_Video_Ai_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_ai_label = /** @type {((inputs?: Compose_Video_Ai_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_Ai_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_ai_label(inputs)
	if (locale === "cs") return __cs.compose_video_ai_label(inputs)
	return __en.compose_video_ai_label(inputs)
});
/**
* | output |
* | --- |
* | "This video is marked as AI-generated in the whole workspace. You can remove the label in the media library, unless an API key or agent set it." |
*
* @param {Compose_Video_Ai_MarkedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_ai_marked = /** @type {((inputs?: Compose_Video_Ai_MarkedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_Ai_MarkedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_ai_marked(inputs)
	if (locale === "cs") return __cs.compose_video_ai_marked(inputs)
	return __en.compose_video_ai_marked(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "Describe the video for people who can't see it. Up to {count} character." |
* | * | "Describe the video for people who can't see it. Up to {count} characters." |
*
* @param {Compose_Video_Alt_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_alt_hint = /** @type {((inputs: Compose_Video_Alt_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_Alt_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_alt_hint(inputs)
	if (locale === "cs") return __cs.compose_video_alt_hint(inputs)
	return __en.compose_video_alt_hint(inputs)
});
/**
* | output |
* | --- |
* | "Alt text for the video" |
*
* @param {Compose_Video_Alt_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_alt_label = /** @type {((inputs?: Compose_Video_Alt_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_Alt_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_alt_label(inputs)
	if (locale === "cs") return __cs.compose_video_alt_label(inputs)
	return __en.compose_video_alt_label(inputs)
});
/**
* | output |
* | --- |
* | "This is the same file, so the video is back in every post that uses it." |
*
* @param {Compose_Video_BackInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_back = /** @type {((inputs?: Compose_Video_BackInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_BackInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_back(inputs)
	if (locale === "cs") return __cs.compose_video_back(inputs)
	return __en.compose_video_back(inputs)
});
/**
* | output |
* | --- |
* | "{name}: only MP4, QuickTime and WebM videos can be added." |
*
* @param {Compose_Video_Bad_TypeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_bad_type = /** @type {((inputs: Compose_Video_Bad_TypeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_Bad_TypeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_bad_type(inputs)
	if (locale === "cs") return __cs.compose_video_bad_type(inputs)
	return __en.compose_video_bad_type(inputs)
});
/**
* | output |
* | --- |
* | "The file of this video was deleted after publishing. You can save the draft as it is. To publish it, add the video again." |
*
* @param {Compose_Video_ClearedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_cleared = /** @type {((inputs?: Compose_Video_ClearedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_ClearedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_cleared(inputs)
	if (locale === "cs") return __cs.compose_video_cleared(inputs)
	return __en.compose_video_cleared(inputs)
});
/**
* | output |
* | --- |
* | "The file of this video was deleted after publishing, so the moment chosen as its cover can't be taken out of it. To save the draft, remove that cover from ev..." |
*
* @param {Compose_Video_Cleared_MomentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_cleared_moment = /** @type {((inputs?: Compose_Video_Cleared_MomentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_Cleared_MomentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_cleared_moment(inputs)
	if (locale === "cs") return __cs.compose_video_cleared_moment(inputs)
	return __en.compose_video_cleared_moment(inputs)
});
/**
* | output |
* | --- |
* | "The stored file of this video is damaged or missing. You can save the draft as it is. To publish it, add the video again." |
*
* @param {Compose_Video_DamagedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_damaged = /** @type {((inputs?: Compose_Video_DamagedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_DamagedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_damaged(inputs)
	if (locale === "cs") return __cs.compose_video_damaged(inputs)
	return __en.compose_video_damaged(inputs)
});
/**
* | output |
* | --- |
* | "The stored file of this video is damaged or missing, so the moment chosen as its cover can't be taken out of it. To save the draft, remove that cover from ev..." |
*
* @param {Compose_Video_Damaged_MomentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_damaged_moment = /** @type {((inputs?: Compose_Video_Damaged_MomentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_Damaged_MomentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_damaged_moment(inputs)
	if (locale === "cs") return __cs.compose_video_damaged_moment(inputs)
	return __en.compose_video_damaged_moment(inputs)
});
/**
* | output |
* | --- |
* | "Video already in this post" |
*
* @param {Compose_Video_ExistingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_existing = /** @type {((inputs?: Compose_Video_ExistingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_ExistingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_existing(inputs)
	if (locale === "cs") return __cs.compose_video_existing(inputs)
	return __en.compose_video_existing(inputs)
});
/**
* | output |
* | --- |
* | "Or one MP4, QuickTime or WebM video up to {max}." |
*
* @param {Compose_Video_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_hint = /** @type {((inputs: Compose_Video_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_hint(inputs)
	if (locale === "cs") return __cs.compose_video_hint(inputs)
	return __en.compose_video_hint(inputs)
});
/**
* | output |
* | --- |
* | "A post can have only one video." |
*
* @param {Compose_Video_LimitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_limit = /** @type {((inputs?: Compose_Video_LimitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_LimitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_limit(inputs)
	if (locale === "cs") return __cs.compose_video_limit(inputs)
	return __en.compose_video_limit(inputs)
});
/**
* | output |
* | --- |
* | "This isn't the same file, so it was added as a new video. This post uses it now. In other posts you have to add it yourself." |
*
* @param {Compose_Video_OtherInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_other = /** @type {((inputs?: Compose_Video_OtherInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_OtherInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_other(inputs)
	if (locale === "cs") return __cs.compose_video_other(inputs)
	return __en.compose_video_other(inputs)
});
/**
* | output |
* | --- |
* | "Preview of {name}" |
*
* @param {Compose_Video_PreviewInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_preview = /** @type {((inputs: Compose_Video_PreviewInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_PreviewInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_preview(inputs)
	if (locale === "cs") return __cs.compose_video_preview(inputs)
	return __en.compose_video_preview(inputs)
});
/**
* | output |
* | --- |
* | "Processing…" |
*
* @param {Compose_Video_ProcessingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_processing = /** @type {((inputs?: Compose_Video_ProcessingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_ProcessingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_processing(inputs)
	if (locale === "cs") return __cs.compose_video_processing(inputs)
	return __en.compose_video_processing(inputs)
});
/**
* | output |
* | --- |
* | "Upload progress" |
*
* @param {Compose_Video_ProgressInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_progress = /** @type {((inputs?: Compose_Video_ProgressInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_ProgressInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_progress(inputs)
	if (locale === "cs") return __cs.compose_video_progress(inputs)
	return __en.compose_video_progress(inputs)
});
/**
* | output |
* | --- |
* | "Ready" |
*
* @param {Compose_Video_ReadyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_ready = /** @type {((inputs?: Compose_Video_ReadyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_ReadyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_ready(inputs)
	if (locale === "cs") return __cs.compose_video_ready(inputs)
	return __en.compose_video_ready(inputs)
});
/**
* | output |
* | --- |
* | "Ready, {duration}" |
*
* @param {Compose_Video_Ready_DurationInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_ready_duration = /** @type {((inputs: Compose_Video_Ready_DurationInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_Ready_DurationInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_ready_duration(inputs)
	if (locale === "cs") return __cs.compose_video_ready_duration(inputs)
	return __en.compose_video_ready_duration(inputs)
});
/**
* | output |
* | --- |
* | "Retry" |
*
* @param {Compose_Video_RetryInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_retry = /** @type {((inputs?: Compose_Video_RetryInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_RetryInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_retry(inputs)
	if (locale === "cs") return __cs.compose_video_retry(inputs)
	return __en.compose_video_retry(inputs)
});
/**
* | output |
* | --- |
* | "{name}: the video is larger than {max}." |
*
* @param {Compose_Video_Too_BigInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_too_big = /** @type {((inputs: Compose_Video_Too_BigInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_Too_BigInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_too_big(inputs)
	if (locale === "cs") return __cs.compose_video_too_big(inputs)
	return __en.compose_video_too_big(inputs)
});
/**
* | output |
* | --- |
* | "Uploading… {percent}" |
*
* @param {Compose_Video_UploadingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_video_uploading = /** @type {((inputs: Compose_Video_UploadingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Video_UploadingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_video_uploading(inputs)
	if (locale === "cs") return __cs.compose_video_uploading(inputs)
	return __en.compose_video_uploading(inputs)
});
/**
* | output |
* | --- |
* | "Audience" |
*
* @param {Compose_Youtube_AudienceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_youtube_audience = /** @type {((inputs?: Compose_Youtube_AudienceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Youtube_AudienceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_youtube_audience(inputs)
	if (locale === "cs") return __cs.compose_youtube_audience(inputs)
	return __en.compose_youtube_audience(inputs)
});
/**
* | output |
* | --- |
* | "Channel default" |
*
* @param {Compose_Youtube_Audience_DefaultInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_youtube_audience_default = /** @type {((inputs?: Compose_Youtube_Audience_DefaultInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Youtube_Audience_DefaultInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_youtube_audience_default(inputs)
	if (locale === "cs") return __cs.compose_youtube_audience_default(inputs)
	return __en.compose_youtube_audience_default(inputs)
});
/**
* | output |
* | --- |
* | "Use first line" |
*
* @param {Compose_Youtube_First_LineInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_youtube_first_line = /** @type {((inputs?: Compose_Youtube_First_LineInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Youtube_First_LineInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_youtube_first_line(inputs)
	if (locale === "cs") return __cs.compose_youtube_first_line(inputs)
	return __en.compose_youtube_first_line(inputs)
});
/**
* | output |
* | --- |
* | "Made for kids" |
*
* @param {Compose_Youtube_KidsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_youtube_kids = /** @type {((inputs?: Compose_Youtube_KidsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Youtube_KidsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_youtube_kids(inputs)
	if (locale === "cs") return __cs.compose_youtube_kids(inputs)
	return __en.compose_youtube_kids(inputs)
});
/**
* | output |
* | --- |
* | "Not made for kids" |
*
* @param {Compose_Youtube_Not_KidsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_youtube_not_kids = /** @type {((inputs?: Compose_Youtube_Not_KidsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Youtube_Not_KidsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_youtube_not_kids(inputs)
	if (locale === "cs") return __cs.compose_youtube_not_kids(inputs)
	return __en.compose_youtube_not_kids(inputs)
});
/**
* | output |
* | --- |
* | "Private" |
*
* @param {Compose_Youtube_PrivateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_youtube_private = /** @type {((inputs?: Compose_Youtube_PrivateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Youtube_PrivateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_youtube_private(inputs)
	if (locale === "cs") return __cs.compose_youtube_private(inputs)
	return __en.compose_youtube_private(inputs)
});
/**
* | output |
* | --- |
* | "Public" |
*
* @param {Compose_Youtube_PublicInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_youtube_public = /** @type {((inputs?: Compose_Youtube_PublicInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Youtube_PublicInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_youtube_public(inputs)
	if (locale === "cs") return __cs.compose_youtube_public(inputs)
	return __en.compose_youtube_public(inputs)
});
/**
* | output |
* | --- |
* | "Required" |
*
* @param {Compose_Youtube_RequiredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_youtube_required = /** @type {((inputs?: Compose_Youtube_RequiredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Youtube_RequiredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_youtube_required(inputs)
	if (locale === "cs") return __cs.compose_youtube_required(inputs)
	return __en.compose_youtube_required(inputs)
});
/**
* | output |
* | --- |
* | "The tag “{tag}” is longer than {max} characters." |
*
* @param {Compose_Youtube_Tag_Too_LongInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_youtube_tag_too_long = /** @type {((inputs: Compose_Youtube_Tag_Too_LongInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Youtube_Tag_Too_LongInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_youtube_tag_too_long(inputs)
	if (locale === "cs") return __cs.compose_youtube_tag_too_long(inputs)
	return __en.compose_youtube_tag_too_long(inputs)
});
/**
* | output |
* | --- |
* | "YouTube leaves out tags with only one character, such as “{tag}”." |
*
* @param {Compose_Youtube_Tag_Too_ShortInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_youtube_tag_too_short = /** @type {((inputs: Compose_Youtube_Tag_Too_ShortInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Youtube_Tag_Too_ShortInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_youtube_tag_too_short(inputs)
	if (locale === "cs") return __cs.compose_youtube_tag_too_short(inputs)
	return __en.compose_youtube_tag_too_short(inputs)
});
/**
* | output |
* | --- |
* | "YouTube tags" |
*
* @param {Compose_Youtube_TagsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_youtube_tags = /** @type {((inputs?: Compose_Youtube_TagsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Youtube_TagsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_youtube_tags(inputs)
	if (locale === "cs") return __cs.compose_youtube_tags(inputs)
	return __en.compose_youtube_tags(inputs)
});
/**
* | output |
* | --- |
* | "Tags can't contain {chars}." |
*
* @param {Compose_Youtube_Tags_CharsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_youtube_tags_chars = /** @type {((inputs: Compose_Youtube_Tags_CharsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Youtube_Tags_CharsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_youtube_tags_chars(inputs)
	if (locale === "cs") return __cs.compose_youtube_tags_chars(inputs)
	return __en.compose_youtube_tags_chars(inputs)
});
/**
* | output |
* | --- |
* | "Separate tags with commas. They are published with the video, unlike the tags that sort posts in Kronaut." |
*
* @param {Compose_Youtube_Tags_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_youtube_tags_hint = /** @type {((inputs?: Compose_Youtube_Tags_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Youtube_Tags_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_youtube_tags_hint(inputs)
	if (locale === "cs") return __cs.compose_youtube_tags_hint(inputs)
	return __en.compose_youtube_tags_hint(inputs)
});
/**
* | output |
* | --- |
* | "The tags are too long together." |
*
* @param {Compose_Youtube_Tags_Too_LongInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_youtube_tags_too_long = /** @type {((inputs?: Compose_Youtube_Tags_Too_LongInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Youtube_Tags_Too_LongInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_youtube_tags_too_long(inputs)
	if (locale === "cs") return __cs.compose_youtube_tags_too_long(inputs)
	return __en.compose_youtube_tags_too_long(inputs)
});
/**
* | output |
* | --- |
* | "Title" |
*
* @param {Compose_Youtube_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_youtube_title = /** @type {((inputs?: Compose_Youtube_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Youtube_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_youtube_title(inputs)
	if (locale === "cs") return __cs.compose_youtube_title(inputs)
	return __en.compose_youtube_title(inputs)
});
/**
* | output |
* | --- |
* | "The title can't contain {chars}." |
*
* @param {Compose_Youtube_Title_CharsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_youtube_title_chars = /** @type {((inputs: Compose_Youtube_Title_CharsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Youtube_Title_CharsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_youtube_title_chars(inputs)
	if (locale === "cs") return __cs.compose_youtube_title_chars(inputs)
	return __en.compose_youtube_title_chars(inputs)
});
/**
* | output |
* | --- |
* | "{count} / {max}" |
*
* @param {Compose_Youtube_Title_CountInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_youtube_title_count = /** @type {((inputs: Compose_Youtube_Title_CountInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Youtube_Title_CountInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_youtube_title_count(inputs)
	if (locale === "cs") return __cs.compose_youtube_title_count(inputs)
	return __en.compose_youtube_title_count(inputs)
});
/**
* | output |
* | --- |
* | "The title is too long." |
*
* @param {Compose_Youtube_Title_Too_LongInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_youtube_title_too_long = /** @type {((inputs?: Compose_Youtube_Title_Too_LongInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Youtube_Title_Too_LongInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_youtube_title_too_long(inputs)
	if (locale === "cs") return __cs.compose_youtube_title_too_long(inputs)
	return __en.compose_youtube_title_too_long(inputs)
});
/**
* | output |
* | --- |
* | "Unlisted" |
*
* @param {Compose_Youtube_UnlistedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_youtube_unlisted = /** @type {((inputs?: Compose_Youtube_UnlistedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Youtube_UnlistedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_youtube_unlisted(inputs)
	if (locale === "cs") return __cs.compose_youtube_unlisted(inputs)
	return __en.compose_youtube_unlisted(inputs)
});
/**
* | output |
* | --- |
* | "Visibility" |
*
* @param {Compose_Youtube_VisibilityInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const compose_youtube_visibility = /** @type {((inputs?: Compose_Youtube_VisibilityInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Compose_Youtube_VisibilityInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.compose_youtube_visibility(inputs)
	if (locale === "cs") return __cs.compose_youtube_visibility(inputs)
	return __en.compose_youtube_visibility(inputs)
});
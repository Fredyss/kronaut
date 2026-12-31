import { getLocale, experimentalStaticLocale } from "../runtime.js"

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} Media_Ai_BadgeInputs */
/** @typedef {{}} Media_Ai_LockedInputs */
/** @typedef {{}} Media_Ai_RemoveInputs */
/** @typedef {{}} Media_Ai_RemovedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Media_Alt_HintInputs */
/** @typedef {{}} Media_Alt_LabelInputs */
/** @typedef {{}} Media_Alt_SaveInputs */
/** @typedef {{}} Media_Alt_SavedInputs */
/** @typedef {{}} Media_Brand_AgainInputs */
/** @typedef {{}} Media_Brand_Agent_WordsInputs */
/** @typedef {{}} Media_Brand_BackgroundInputs */
/** @typedef {{}} Media_Brand_BrandInputs */
/** @typedef {{}} Media_Brand_Color_AccentInputs */
/** @typedef {{}} Media_Brand_Color_DarkInputs */
/** @typedef {{}} Media_Brand_Color_LightInputs */
/** @typedef {{}} Media_Brand_Color_MainInputs */
/** @typedef {{}} Media_Brand_ContrastInputs */
/** @typedef {{}} Media_Brand_FailedInputs */
/** @typedef {{}} Media_Brand_FormatInputs */
/** @typedef {{}} Media_Brand_Format_LandscapeInputs */
/** @typedef {{}} Media_Brand_Format_PortraitInputs */
/** @typedef {{}} Media_Brand_Format_SquareInputs */
/** @typedef {{}} Media_Brand_Format_StoryInputs */
/** @typedef {{}} Media_Brand_GoneInputs */
/** @typedef {{}} Media_Brand_IntroInputs */
/** @typedef {{}} Media_Brand_LayoutInputs */
/** @typedef {{}} Media_Brand_Layout_EventInputs */
/** @typedef {{}} Media_Brand_Layout_HeadlineInputs */
/** @typedef {{}} Media_Brand_Layout_ListInputs */
/** @typedef {{}} Media_Brand_Layout_NumberInputs */
/** @typedef {{}} Media_Brand_Layout_PhotoInputs */
/** @typedef {{}} Media_Brand_Layout_ProductInputs */
/** @typedef {{}} Media_Brand_Layout_QuoteInputs */
/** @typedef {{}} Media_Brand_Logo_DamagedInputs */
/** @typedef {{}} Media_Brand_MadeInputs */
/** @typedef {{}} Media_Brand_MakeInputs */
/** @typedef {{}} Media_Brand_NoneInputs */
/** @typedef {{}} Media_Brand_None_LinkInputs */
/** @typedef {{ label: NonNullable<unknown> }} Media_Brand_OptionalInputs */
/** @typedef {{}} Media_Brand_PhotoInputs */
/** @typedef {{}} Media_Brand_Photo_AiInputs */
/** @typedef {{}} Media_Brand_Photo_CurrentInputs */
/** @typedef {{}} Media_Brand_Photo_DamagedInputs */
/** @typedef {{}} Media_Brand_Photo_EmptyInputs */
/** @typedef {{}} Media_Brand_Photo_GoneInputs */
/** @typedef {{}} Media_Brand_Photo_NoneInputs */
/** @typedef {{ date: NonNullable<unknown> }} Media_Brand_Photo_OfInputs */
/** @typedef {{}} Media_Brand_Photo_SizeInputs */
/** @typedef {{}} Media_Brand_Photo_TypeInputs */
/** @typedef {{}} Media_Brand_Photo_UploadInputs */
/** @typedef {{}} Media_Brand_Photo_UploadingInputs */
/** @typedef {{}} Media_Brand_PickInputs */
/** @typedef {{}} Media_Brand_PreviewInputs */
/** @typedef {{}} Media_Brand_Preview_AltInputs */
/** @typedef {{}} Media_Brand_Style_ChangedInputs */
/** @typedef {{}} Media_Brand_SubmitInputs */
/** @typedef {{}} Media_Brand_SubmittingInputs */
/** @typedef {{ character: NonNullable<unknown> }} Media_Brand_Text_CharacterInputs */
/** @typedef {{}} Media_Brand_Text_DateInputs */
/** @typedef {{}} Media_Brand_Text_HeadlineInputs */
/** @typedef {{}} Media_Brand_Text_LabelInputs */
/** @typedef {{ limit: NonNullable<unknown> }} Media_Brand_Text_LongInputs */
/** @typedef {{}} Media_Brand_Text_MissingInputs */
/** @typedef {{}} Media_Brand_Text_NameInputs */
/** @typedef {{}} Media_Brand_Text_NumberInputs */
/** @typedef {{}} Media_Brand_Text_PlaceInputs */
/** @typedef {{ number: NonNullable<unknown> }} Media_Brand_Text_PointInputs */
/** @typedef {{}} Media_Brand_Text_PriceInputs */
/** @typedef {{}} Media_Brand_Text_ProductInputs */
/** @typedef {{}} Media_Brand_Text_QuoteInputs */
/** @typedef {{}} Media_Brand_Text_RoleInputs */
/** @typedef {{}} Media_Brand_Text_SourceInputs */
/** @typedef {{}} Media_Brand_Text_TextInputs */
/** @typedef {{}} Media_Brand_Text_TimeInputs */
/** @typedef {{}} Media_Brand_Text_TitleInputs */
/** @typedef {{}} Media_Create_PostInputs */
/** @typedef {{}} Media_Create_Post_UnsavedInputs */
/** @typedef {{}} Media_DeleteInputs */
/** @typedef {{}} Media_Delete_BodyInputs */
/** @typedef {{}} Media_Delete_ConfirmInputs */
/** @typedef {{}} Media_DeletedInputs */
/** @typedef {{}} Media_DimensionsInputs */
/** @typedef {{ width: NonNullable<unknown>, height: NonNullable<unknown> }} Media_Dimensions_ValueInputs */
/** @typedef {{}} Media_DurationInputs */
/** @typedef {{}} Media_Empty_BodyInputs */
/** @typedef {{}} Media_Empty_FilteredInputs */
/** @typedef {{}} Media_Empty_TitleInputs */
/** @typedef {{}} Media_File_DamagedInputs */
/** @typedef {{}} Media_Filter_AllInputs */
/** @typedef {{}} Media_Filter_ImagesInputs */
/** @typedef {{}} Media_Filter_LabelInputs */
/** @typedef {{}} Media_Filter_VideosInputs */
/** @typedef {{ count: NonNullable<unknown> }} Media_In_UseInputs */
/** @typedef {{}} Media_In_Use_ErrorInputs */
/** @typedef {{}} Media_Keep_HintInputs */
/** @typedef {{}} Media_Kind_ImageInputs */
/** @typedef {{}} Media_Kind_VideoInputs */
/** @typedef {{}} Media_Link_GoneInputs */
/** @typedef {{}} Media_Load_MoreInputs */
/** @typedef {{ date: NonNullable<unknown> }} Media_Open_ImageInputs */
/** @typedef {{ date: NonNullable<unknown> }} Media_Open_VideoInputs */
/** @typedef {{}} Media_SizeInputs */
/** @typedef {{}} Media_State_ProcessingInputs */
/** @typedef {{}} Media_State_RejectedInputs */
/** @typedef {{}} Media_SubtitleInputs */
/** @typedef {{}} Media_TitleInputs */
/** @typedef {{}} Media_TypeInputs */
/** @typedef {{}} Media_UploadedInputs */
/** @typedef {{}} Media_Usage_NoneInputs */
/** @typedef {{ when: NonNullable<unknown> }} Media_Usage_ScheduledInputs */
/** @typedef {{}} Media_Usage_TitleInputs */
/** @typedef {{}} Media_Usage_UntitledInputs */
import * as __en from "./en.js"
import * as __sk from "./sk.js"
import * as __cs from "./cs.js"
/**
* | output |
* | --- |
* | "AI-generated" |
*
* @param {Media_Ai_BadgeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_ai_badge = /** @type {((inputs?: Media_Ai_BadgeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Ai_BadgeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_ai_badge(inputs)
	if (locale === "cs") return __cs.media_ai_badge(inputs)
	return __en.media_ai_badge(inputs)
});
/**
* | output |
* | --- |
* | "The label stays: an API key or agent uploaded or labelled this file." |
*
* @param {Media_Ai_LockedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_ai_locked = /** @type {((inputs?: Media_Ai_LockedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Ai_LockedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_ai_locked(inputs)
	if (locale === "cs") return __cs.media_ai_locked(inputs)
	return __en.media_ai_locked(inputs)
});
/**
* | output |
* | --- |
* | "Remove AI label" |
*
* @param {Media_Ai_RemoveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_ai_remove = /** @type {((inputs?: Media_Ai_RemoveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Ai_RemoveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_ai_remove(inputs)
	if (locale === "cs") return __cs.media_ai_remove(inputs)
	return __en.media_ai_remove(inputs)
});
/**
* | output |
* | --- |
* | "AI label removed." |
*
* @param {Media_Ai_RemovedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_ai_removed = /** @type {((inputs?: Media_Ai_RemovedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Ai_RemovedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_ai_removed(inputs)
	if (locale === "cs") return __cs.media_ai_removed(inputs)
	return __en.media_ai_removed(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "New posts start with this description. Posts that already use the file keep their own. Up to {count} character." |
* | * | "New posts start with this description. Posts that already use the file keep their own. Up to {count} characters." |
*
* @param {Media_Alt_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_alt_hint = /** @type {((inputs: Media_Alt_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Alt_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_alt_hint(inputs)
	if (locale === "cs") return __cs.media_alt_hint(inputs)
	return __en.media_alt_hint(inputs)
});
/**
* | output |
* | --- |
* | "Alt text" |
*
* @param {Media_Alt_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_alt_label = /** @type {((inputs?: Media_Alt_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Alt_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_alt_label(inputs)
	if (locale === "cs") return __cs.media_alt_label(inputs)
	return __en.media_alt_label(inputs)
});
/**
* | output |
* | --- |
* | "Save alt text" |
*
* @param {Media_Alt_SaveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_alt_save = /** @type {((inputs?: Media_Alt_SaveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Alt_SaveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_alt_save(inputs)
	if (locale === "cs") return __cs.media_alt_save(inputs)
	return __en.media_alt_save(inputs)
});
/**
* | output |
* | --- |
* | "Alt text saved." |
*
* @param {Media_Alt_SavedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_alt_saved = /** @type {((inputs?: Media_Alt_SavedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Alt_SavedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_alt_saved(inputs)
	if (locale === "cs") return __cs.media_alt_saved(inputs)
	return __en.media_alt_saved(inputs)
});
/**
* | output |
* | --- |
* | "Make again with a change" |
*
* @param {Media_Brand_AgainInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_again = /** @type {((inputs?: Media_Brand_AgainInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_AgainInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_again(inputs)
	if (locale === "cs") return __cs.media_brand_again(inputs)
	return __en.media_brand_again(inputs)
});
/**
* | output |
* | --- |
* | "An agent wrote words in this image, so a post that uses the new one needs a person's approval." |
*
* @param {Media_Brand_Agent_WordsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_agent_words = /** @type {((inputs?: Media_Brand_Agent_WordsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Agent_WordsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_agent_words(inputs)
	if (locale === "cs") return __cs.media_brand_agent_words(inputs)
	return __en.media_brand_agent_words(inputs)
});
/**
* | output |
* | --- |
* | "Background" |
*
* @param {Media_Brand_BackgroundInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_background = /** @type {((inputs?: Media_Brand_BackgroundInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_BackgroundInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_background(inputs)
	if (locale === "cs") return __cs.media_brand_background(inputs)
	return __en.media_brand_background(inputs)
});
/**
* | output |
* | --- |
* | "Brand" |
*
* @param {Media_Brand_BrandInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_brand = /** @type {((inputs?: Media_Brand_BrandInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_BrandInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_brand(inputs)
	if (locale === "cs") return __cs.media_brand_brand(inputs)
	return __en.media_brand_brand(inputs)
});
/**
* | output |
* | --- |
* | "Accent color" |
*
* @param {Media_Brand_Color_AccentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_color_accent = /** @type {((inputs?: Media_Brand_Color_AccentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Color_AccentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_color_accent(inputs)
	if (locale === "cs") return __cs.media_brand_color_accent(inputs)
	return __en.media_brand_color_accent(inputs)
});
/**
* | output |
* | --- |
* | "Dark color" |
*
* @param {Media_Brand_Color_DarkInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_color_dark = /** @type {((inputs?: Media_Brand_Color_DarkInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Color_DarkInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_color_dark(inputs)
	if (locale === "cs") return __cs.media_brand_color_dark(inputs)
	return __en.media_brand_color_dark(inputs)
});
/**
* | output |
* | --- |
* | "Light color" |
*
* @param {Media_Brand_Color_LightInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_color_light = /** @type {((inputs?: Media_Brand_Color_LightInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Color_LightInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_color_light(inputs)
	if (locale === "cs") return __cs.media_brand_color_light(inputs)
	return __en.media_brand_color_light(inputs)
});
/**
* | output |
* | --- |
* | "Main color" |
*
* @param {Media_Brand_Color_MainInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_color_main = /** @type {((inputs?: Media_Brand_Color_MainInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Color_MainInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_color_main(inputs)
	if (locale === "cs") return __cs.media_brand_color_main(inputs)
	return __en.media_brand_color_main(inputs)
});
/**
* | output |
* | --- |
* | "Text is hard to read on this background. Choose another one." |
*
* @param {Media_Brand_ContrastInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_contrast = /** @type {((inputs?: Media_Brand_ContrastInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_ContrastInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_contrast(inputs)
	if (locale === "cs") return __cs.media_brand_contrast(inputs)
	return __en.media_brand_contrast(inputs)
});
/**
* | output |
* | --- |
* | "The image can't be drawn right now. Try again shortly." |
*
* @param {Media_Brand_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_failed = /** @type {((inputs?: Media_Brand_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_failed(inputs)
	if (locale === "cs") return __cs.media_brand_failed(inputs)
	return __en.media_brand_failed(inputs)
});
/**
* | output |
* | --- |
* | "Format" |
*
* @param {Media_Brand_FormatInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_format = /** @type {((inputs?: Media_Brand_FormatInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_FormatInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_format(inputs)
	if (locale === "cs") return __cs.media_brand_format(inputs)
	return __en.media_brand_format(inputs)
});
/**
* | output |
* | --- |
* | "Landscape" |
*
* @param {Media_Brand_Format_LandscapeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_format_landscape = /** @type {((inputs?: Media_Brand_Format_LandscapeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Format_LandscapeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_format_landscape(inputs)
	if (locale === "cs") return __cs.media_brand_format_landscape(inputs)
	return __en.media_brand_format_landscape(inputs)
});
/**
* | output |
* | --- |
* | "Portrait" |
*
* @param {Media_Brand_Format_PortraitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_format_portrait = /** @type {((inputs?: Media_Brand_Format_PortraitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Format_PortraitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_format_portrait(inputs)
	if (locale === "cs") return __cs.media_brand_format_portrait(inputs)
	return __en.media_brand_format_portrait(inputs)
});
/**
* | output |
* | --- |
* | "Square" |
*
* @param {Media_Brand_Format_SquareInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_format_square = /** @type {((inputs?: Media_Brand_Format_SquareInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Format_SquareInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_format_square(inputs)
	if (locale === "cs") return __cs.media_brand_format_square(inputs)
	return __en.media_brand_format_square(inputs)
});
/**
* | output |
* | --- |
* | "Story" |
*
* @param {Media_Brand_Format_StoryInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_format_story = /** @type {((inputs?: Media_Brand_Format_StoryInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Format_StoryInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_format_story(inputs)
	if (locale === "cs") return __cs.media_brand_format_story(inputs)
	return __en.media_brand_format_story(inputs)
});
/**
* | output |
* | --- |
* | "The brand of this image is archived or has no style any more. Choose the brand the new image is for." |
*
* @param {Media_Brand_GoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_gone = /** @type {((inputs?: Media_Brand_GoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_GoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_gone(inputs)
	if (locale === "cs") return __cs.media_brand_gone(inputs)
	return __en.media_brand_gone(inputs)
});
/**
* | output |
* | --- |
* | "Choose a layout and write the texts. The logo, colors and fonts come from the brand's style." |
*
* @param {Media_Brand_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_intro = /** @type {((inputs?: Media_Brand_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_intro(inputs)
	if (locale === "cs") return __cs.media_brand_intro(inputs)
	return __en.media_brand_intro(inputs)
});
/**
* | output |
* | --- |
* | "Layout" |
*
* @param {Media_Brand_LayoutInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_layout = /** @type {((inputs?: Media_Brand_LayoutInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_LayoutInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_layout(inputs)
	if (locale === "cs") return __cs.media_brand_layout(inputs)
	return __en.media_brand_layout(inputs)
});
/**
* | output |
* | --- |
* | "Event" |
*
* @param {Media_Brand_Layout_EventInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_layout_event = /** @type {((inputs?: Media_Brand_Layout_EventInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Layout_EventInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_layout_event(inputs)
	if (locale === "cs") return __cs.media_brand_layout_event(inputs)
	return __en.media_brand_layout_event(inputs)
});
/**
* | output |
* | --- |
* | "Headline" |
*
* @param {Media_Brand_Layout_HeadlineInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_layout_headline = /** @type {((inputs?: Media_Brand_Layout_HeadlineInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Layout_HeadlineInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_layout_headline(inputs)
	if (locale === "cs") return __cs.media_brand_layout_headline(inputs)
	return __en.media_brand_layout_headline(inputs)
});
/**
* | output |
* | --- |
* | "List" |
*
* @param {Media_Brand_Layout_ListInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_layout_list = /** @type {((inputs?: Media_Brand_Layout_ListInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Layout_ListInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_layout_list(inputs)
	if (locale === "cs") return __cs.media_brand_layout_list(inputs)
	return __en.media_brand_layout_list(inputs)
});
/**
* | output |
* | --- |
* | "Number" |
*
* @param {Media_Brand_Layout_NumberInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_layout_number = /** @type {((inputs?: Media_Brand_Layout_NumberInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Layout_NumberInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_layout_number(inputs)
	if (locale === "cs") return __cs.media_brand_layout_number(inputs)
	return __en.media_brand_layout_number(inputs)
});
/**
* | output |
* | --- |
* | "Photo" |
*
* @param {Media_Brand_Layout_PhotoInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_layout_photo = /** @type {((inputs?: Media_Brand_Layout_PhotoInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Layout_PhotoInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_layout_photo(inputs)
	if (locale === "cs") return __cs.media_brand_layout_photo(inputs)
	return __en.media_brand_layout_photo(inputs)
});
/**
* | output |
* | --- |
* | "Product" |
*
* @param {Media_Brand_Layout_ProductInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_layout_product = /** @type {((inputs?: Media_Brand_Layout_ProductInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Layout_ProductInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_layout_product(inputs)
	if (locale === "cs") return __cs.media_brand_layout_product(inputs)
	return __en.media_brand_layout_product(inputs)
});
/**
* | output |
* | --- |
* | "Quote" |
*
* @param {Media_Brand_Layout_QuoteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_layout_quote = /** @type {((inputs?: Media_Brand_Layout_QuoteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Layout_QuoteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_layout_quote(inputs)
	if (locale === "cs") return __cs.media_brand_layout_quote(inputs)
	return __en.media_brand_layout_quote(inputs)
});
/**
* | output |
* | --- |
* | "The stored file of the brand's logo is damaged or missing. Owners and admins can upload the logo again in Settings → Brands." |
*
* @param {Media_Brand_Logo_DamagedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_logo_damaged = /** @type {((inputs?: Media_Brand_Logo_DamagedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Logo_DamagedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_logo_damaged(inputs)
	if (locale === "cs") return __cs.media_brand_logo_damaged(inputs)
	return __en.media_brand_logo_damaged(inputs)
});
/**
* | output |
* | --- |
* | "The image is in the media library." |
*
* @param {Media_Brand_MadeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_made = /** @type {((inputs?: Media_Brand_MadeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_MadeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_made(inputs)
	if (locale === "cs") return __cs.media_brand_made(inputs)
	return __en.media_brand_made(inputs)
});
/**
* | output |
* | --- |
* | "Make a brand image" |
*
* @param {Media_Brand_MakeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_make = /** @type {((inputs?: Media_Brand_MakeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_MakeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_make(inputs)
	if (locale === "cs") return __cs.media_brand_make(inputs)
	return __en.media_brand_make(inputs)
});
/**
* | output |
* | --- |
* | "No brand has a style yet. Owners and admins set it up in Settings → Brands." |
*
* @param {Media_Brand_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_none = /** @type {((inputs?: Media_Brand_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_none(inputs)
	if (locale === "cs") return __cs.media_brand_none(inputs)
	return __en.media_brand_none(inputs)
});
/**
* | output |
* | --- |
* | "Go to brands" |
*
* @param {Media_Brand_None_LinkInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_none_link = /** @type {((inputs?: Media_Brand_None_LinkInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_None_LinkInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_none_link(inputs)
	if (locale === "cs") return __cs.media_brand_none_link(inputs)
	return __en.media_brand_none_link(inputs)
});
/**
* | output |
* | --- |
* | "{label} (optional)" |
*
* @param {Media_Brand_OptionalInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_optional = /** @type {((inputs: Media_Brand_OptionalInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_OptionalInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_optional(inputs)
	if (locale === "cs") return __cs.media_brand_optional(inputs)
	return __en.media_brand_optional(inputs)
});
/**
* | output |
* | --- |
* | "Photo" |
*
* @param {Media_Brand_PhotoInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_photo = /** @type {((inputs?: Media_Brand_PhotoInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_PhotoInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_photo(inputs)
	if (locale === "cs") return __cs.media_brand_photo(inputs)
	return __en.media_brand_photo(inputs)
});
/**
* | output |
* | --- |
* | "The photo I upload was made with AI" |
*
* @param {Media_Brand_Photo_AiInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_photo_ai = /** @type {((inputs?: Media_Brand_Photo_AiInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Photo_AiInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_photo_ai(inputs)
	if (locale === "cs") return __cs.media_brand_photo_ai(inputs)
	return __en.media_brand_photo_ai(inputs)
});
/**
* | output |
* | --- |
* | "Photo used before" |
*
* @param {Media_Brand_Photo_CurrentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_photo_current = /** @type {((inputs?: Media_Brand_Photo_CurrentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Photo_CurrentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_photo_current(inputs)
	if (locale === "cs") return __cs.media_brand_photo_current(inputs)
	return __en.media_brand_photo_current(inputs)
});
/**
* | output |
* | --- |
* | "The stored file of this photo is damaged or missing. Upload it again or choose another one." |
*
* @param {Media_Brand_Photo_DamagedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_photo_damaged = /** @type {((inputs?: Media_Brand_Photo_DamagedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Photo_DamagedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_photo_damaged(inputs)
	if (locale === "cs") return __cs.media_brand_photo_damaged(inputs)
	return __en.media_brand_photo_damaged(inputs)
});
/**
* | output |
* | --- |
* | "No images in the library yet." |
*
* @param {Media_Brand_Photo_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_photo_empty = /** @type {((inputs?: Media_Brand_Photo_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Photo_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_photo_empty(inputs)
	if (locale === "cs") return __cs.media_brand_photo_empty(inputs)
	return __en.media_brand_photo_empty(inputs)
});
/**
* | output |
* | --- |
* | "This photo can't be used any more. Choose another one." |
*
* @param {Media_Brand_Photo_GoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_photo_gone = /** @type {((inputs?: Media_Brand_Photo_GoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Photo_GoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_photo_gone(inputs)
	if (locale === "cs") return __cs.media_brand_photo_gone(inputs)
	return __en.media_brand_photo_gone(inputs)
});
/**
* | output |
* | --- |
* | "No photo" |
*
* @param {Media_Brand_Photo_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_photo_none = /** @type {((inputs?: Media_Brand_Photo_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Photo_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_photo_none(inputs)
	if (locale === "cs") return __cs.media_brand_photo_none(inputs)
	return __en.media_brand_photo_none(inputs)
});
/**
* | output |
* | --- |
* | "Photo uploaded {date}" |
*
* @param {Media_Brand_Photo_OfInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_photo_of = /** @type {((inputs: Media_Brand_Photo_OfInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Photo_OfInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_photo_of(inputs)
	if (locale === "cs") return __cs.media_brand_photo_of(inputs)
	return __en.media_brand_photo_of(inputs)
});
/**
* | output |
* | --- |
* | "The photo is larger than 8 MB." |
*
* @param {Media_Brand_Photo_SizeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_photo_size = /** @type {((inputs?: Media_Brand_Photo_SizeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Photo_SizeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_photo_size(inputs)
	if (locale === "cs") return __cs.media_brand_photo_size(inputs)
	return __en.media_brand_photo_size(inputs)
});
/**
* | output |
* | --- |
* | "Choose a JPEG, PNG or WebP image." |
*
* @param {Media_Brand_Photo_TypeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_photo_type = /** @type {((inputs?: Media_Brand_Photo_TypeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Photo_TypeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_photo_type(inputs)
	if (locale === "cs") return __cs.media_brand_photo_type(inputs)
	return __en.media_brand_photo_type(inputs)
});
/**
* | output |
* | --- |
* | "Upload a photo" |
*
* @param {Media_Brand_Photo_UploadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_photo_upload = /** @type {((inputs?: Media_Brand_Photo_UploadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Photo_UploadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_photo_upload(inputs)
	if (locale === "cs") return __cs.media_brand_photo_upload(inputs)
	return __en.media_brand_photo_upload(inputs)
});
/**
* | output |
* | --- |
* | "Uploading…" |
*
* @param {Media_Brand_Photo_UploadingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_photo_uploading = /** @type {((inputs?: Media_Brand_Photo_UploadingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Photo_UploadingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_photo_uploading(inputs)
	if (locale === "cs") return __cs.media_brand_photo_uploading(inputs)
	return __en.media_brand_photo_uploading(inputs)
});
/**
* | output |
* | --- |
* | "Choose a brand" |
*
* @param {Media_Brand_PickInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_pick = /** @type {((inputs?: Media_Brand_PickInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_PickInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_pick(inputs)
	if (locale === "cs") return __cs.media_brand_pick(inputs)
	return __en.media_brand_pick(inputs)
});
/**
* | output |
* | --- |
* | "Preview" |
*
* @param {Media_Brand_PreviewInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_preview = /** @type {((inputs?: Media_Brand_PreviewInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_PreviewInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_preview(inputs)
	if (locale === "cs") return __cs.media_brand_preview(inputs)
	return __en.media_brand_preview(inputs)
});
/**
* | output |
* | --- |
* | "Preview of the brand image" |
*
* @param {Media_Brand_Preview_AltInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_preview_alt = /** @type {((inputs?: Media_Brand_Preview_AltInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Preview_AltInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_preview_alt(inputs)
	if (locale === "cs") return __cs.media_brand_preview_alt(inputs)
	return __en.media_brand_preview_alt(inputs)
});
/**
* | output |
* | --- |
* | "The brand's style has changed. Close this window and open it again." |
*
* @param {Media_Brand_Style_ChangedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_style_changed = /** @type {((inputs?: Media_Brand_Style_ChangedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Style_ChangedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_style_changed(inputs)
	if (locale === "cs") return __cs.media_brand_style_changed(inputs)
	return __en.media_brand_style_changed(inputs)
});
/**
* | output |
* | --- |
* | "Add to library" |
*
* @param {Media_Brand_SubmitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_submit = /** @type {((inputs?: Media_Brand_SubmitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_SubmitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_submit(inputs)
	if (locale === "cs") return __cs.media_brand_submit(inputs)
	return __en.media_brand_submit(inputs)
});
/**
* | output |
* | --- |
* | "Making the image…" |
*
* @param {Media_Brand_SubmittingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_submitting = /** @type {((inputs?: Media_Brand_SubmittingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_SubmittingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_submitting(inputs)
	if (locale === "cs") return __cs.media_brand_submitting(inputs)
	return __en.media_brand_submitting(inputs)
});
/**
* | output |
* | --- |
* | "The brand's font doesn't have the character “{character}”." |
*
* @param {Media_Brand_Text_CharacterInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_text_character = /** @type {((inputs: Media_Brand_Text_CharacterInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Text_CharacterInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_text_character(inputs)
	if (locale === "cs") return __cs.media_brand_text_character(inputs)
	return __en.media_brand_text_character(inputs)
});
/**
* | output |
* | --- |
* | "Date" |
*
* @param {Media_Brand_Text_DateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_text_date = /** @type {((inputs?: Media_Brand_Text_DateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Text_DateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_text_date(inputs)
	if (locale === "cs") return __cs.media_brand_text_date(inputs)
	return __en.media_brand_text_date(inputs)
});
/**
* | output |
* | --- |
* | "Headline" |
*
* @param {Media_Brand_Text_HeadlineInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_text_headline = /** @type {((inputs?: Media_Brand_Text_HeadlineInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Text_HeadlineInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_text_headline(inputs)
	if (locale === "cs") return __cs.media_brand_text_headline(inputs)
	return __en.media_brand_text_headline(inputs)
});
/**
* | output |
* | --- |
* | "Label" |
*
* @param {Media_Brand_Text_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_text_label = /** @type {((inputs?: Media_Brand_Text_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Text_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_text_label(inputs)
	if (locale === "cs") return __cs.media_brand_text_label(inputs)
	return __en.media_brand_text_label(inputs)
});
/**
* | output |
* | --- |
* | "Too long for this layout. Characters that fit: {limit}." |
*
* @param {Media_Brand_Text_LongInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_text_long = /** @type {((inputs: Media_Brand_Text_LongInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Text_LongInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_text_long(inputs)
	if (locale === "cs") return __cs.media_brand_text_long(inputs)
	return __en.media_brand_text_long(inputs)
});
/**
* | output |
* | --- |
* | "Write something here." |
*
* @param {Media_Brand_Text_MissingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_text_missing = /** @type {((inputs?: Media_Brand_Text_MissingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Text_MissingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_text_missing(inputs)
	if (locale === "cs") return __cs.media_brand_text_missing(inputs)
	return __en.media_brand_text_missing(inputs)
});
/**
* | output |
* | --- |
* | "Name" |
*
* @param {Media_Brand_Text_NameInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_text_name = /** @type {((inputs?: Media_Brand_Text_NameInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Text_NameInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_text_name(inputs)
	if (locale === "cs") return __cs.media_brand_text_name(inputs)
	return __en.media_brand_text_name(inputs)
});
/**
* | output |
* | --- |
* | "Number" |
*
* @param {Media_Brand_Text_NumberInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_text_number = /** @type {((inputs?: Media_Brand_Text_NumberInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Text_NumberInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_text_number(inputs)
	if (locale === "cs") return __cs.media_brand_text_number(inputs)
	return __en.media_brand_text_number(inputs)
});
/**
* | output |
* | --- |
* | "Place" |
*
* @param {Media_Brand_Text_PlaceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_text_place = /** @type {((inputs?: Media_Brand_Text_PlaceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Text_PlaceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_text_place(inputs)
	if (locale === "cs") return __cs.media_brand_text_place(inputs)
	return __en.media_brand_text_place(inputs)
});
/**
* | output |
* | --- |
* | "Point {number}" |
*
* @param {Media_Brand_Text_PointInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_text_point = /** @type {((inputs: Media_Brand_Text_PointInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Text_PointInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_text_point(inputs)
	if (locale === "cs") return __cs.media_brand_text_point(inputs)
	return __en.media_brand_text_point(inputs)
});
/**
* | output |
* | --- |
* | "Price" |
*
* @param {Media_Brand_Text_PriceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_text_price = /** @type {((inputs?: Media_Brand_Text_PriceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Text_PriceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_text_price(inputs)
	if (locale === "cs") return __cs.media_brand_text_price(inputs)
	return __en.media_brand_text_price(inputs)
});
/**
* | output |
* | --- |
* | "Product name" |
*
* @param {Media_Brand_Text_ProductInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_text_product = /** @type {((inputs?: Media_Brand_Text_ProductInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Text_ProductInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_text_product(inputs)
	if (locale === "cs") return __cs.media_brand_text_product(inputs)
	return __en.media_brand_text_product(inputs)
});
/**
* | output |
* | --- |
* | "Quote" |
*
* @param {Media_Brand_Text_QuoteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_text_quote = /** @type {((inputs?: Media_Brand_Text_QuoteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Text_QuoteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_text_quote(inputs)
	if (locale === "cs") return __cs.media_brand_text_quote(inputs)
	return __en.media_brand_text_quote(inputs)
});
/**
* | output |
* | --- |
* | "Role" |
*
* @param {Media_Brand_Text_RoleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_text_role = /** @type {((inputs?: Media_Brand_Text_RoleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Text_RoleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_text_role(inputs)
	if (locale === "cs") return __cs.media_brand_text_role(inputs)
	return __en.media_brand_text_role(inputs)
});
/**
* | output |
* | --- |
* | "Source" |
*
* @param {Media_Brand_Text_SourceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_text_source = /** @type {((inputs?: Media_Brand_Text_SourceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Text_SourceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_text_source(inputs)
	if (locale === "cs") return __cs.media_brand_text_source(inputs)
	return __en.media_brand_text_source(inputs)
});
/**
* | output |
* | --- |
* | "Text" |
*
* @param {Media_Brand_Text_TextInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_text_text = /** @type {((inputs?: Media_Brand_Text_TextInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Text_TextInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_text_text(inputs)
	if (locale === "cs") return __cs.media_brand_text_text(inputs)
	return __en.media_brand_text_text(inputs)
});
/**
* | output |
* | --- |
* | "Time" |
*
* @param {Media_Brand_Text_TimeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_text_time = /** @type {((inputs?: Media_Brand_Text_TimeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Text_TimeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_text_time(inputs)
	if (locale === "cs") return __cs.media_brand_text_time(inputs)
	return __en.media_brand_text_time(inputs)
});
/**
* | output |
* | --- |
* | "Title" |
*
* @param {Media_Brand_Text_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_brand_text_title = /** @type {((inputs?: Media_Brand_Text_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Brand_Text_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_brand_text_title(inputs)
	if (locale === "cs") return __cs.media_brand_text_title(inputs)
	return __en.media_brand_text_title(inputs)
});
/**
* | output |
* | --- |
* | "Create post with this image" |
*
* @param {Media_Create_PostInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_create_post = /** @type {((inputs?: Media_Create_PostInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Create_PostInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_create_post(inputs)
	if (locale === "cs") return __cs.media_create_post(inputs)
	return __en.media_create_post(inputs)
});
/**
* | output |
* | --- |
* | "Save the alt text first, so the post gets it." |
*
* @param {Media_Create_Post_UnsavedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_create_post_unsaved = /** @type {((inputs?: Media_Create_Post_UnsavedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Create_Post_UnsavedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_create_post_unsaved(inputs)
	if (locale === "cs") return __cs.media_create_post_unsaved(inputs)
	return __en.media_create_post_unsaved(inputs)
});
/**
* | output |
* | --- |
* | "Delete" |
*
* @param {Media_DeleteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_delete = /** @type {((inputs?: Media_DeleteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_DeleteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_delete(inputs)
	if (locale === "cs") return __cs.media_delete(inputs)
	return __en.media_delete(inputs)
});
/**
* | output |
* | --- |
* | "Delete this file? It leaves the library now, and its data is erased after 30 days." |
*
* @param {Media_Delete_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_delete_body = /** @type {((inputs?: Media_Delete_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Delete_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_delete_body(inputs)
	if (locale === "cs") return __cs.media_delete_body(inputs)
	return __en.media_delete_body(inputs)
});
/**
* | output |
* | --- |
* | "Delete file" |
*
* @param {Media_Delete_ConfirmInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_delete_confirm = /** @type {((inputs?: Media_Delete_ConfirmInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Delete_ConfirmInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_delete_confirm(inputs)
	if (locale === "cs") return __cs.media_delete_confirm(inputs)
	return __en.media_delete_confirm(inputs)
});
/**
* | output |
* | --- |
* | "File deleted." |
*
* @param {Media_DeletedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_deleted = /** @type {((inputs?: Media_DeletedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_DeletedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_deleted(inputs)
	if (locale === "cs") return __cs.media_deleted(inputs)
	return __en.media_deleted(inputs)
});
/**
* | output |
* | --- |
* | "Dimensions" |
*
* @param {Media_DimensionsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_dimensions = /** @type {((inputs?: Media_DimensionsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_DimensionsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_dimensions(inputs)
	if (locale === "cs") return __cs.media_dimensions(inputs)
	return __en.media_dimensions(inputs)
});
/**
* | output |
* | --- |
* | "{width} × {height} px" |
*
* @param {Media_Dimensions_ValueInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_dimensions_value = /** @type {((inputs: Media_Dimensions_ValueInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Dimensions_ValueInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_dimensions_value(inputs)
	if (locale === "cs") return __cs.media_dimensions_value(inputs)
	return __en.media_dimensions_value(inputs)
});
/**
* | output |
* | --- |
* | "Duration" |
*
* @param {Media_DurationInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_duration = /** @type {((inputs?: Media_DurationInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_DurationInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_duration(inputs)
	if (locale === "cs") return __cs.media_duration(inputs)
	return __en.media_duration(inputs)
});
/**
* | output |
* | --- |
* | "Images and videos you add to posts appear here." |
*
* @param {Media_Empty_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_empty_body = /** @type {((inputs?: Media_Empty_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Empty_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_empty_body(inputs)
	if (locale === "cs") return __cs.media_empty_body(inputs)
	return __en.media_empty_body(inputs)
});
/**
* | output |
* | --- |
* | "Nothing of this kind yet." |
*
* @param {Media_Empty_FilteredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_empty_filtered = /** @type {((inputs?: Media_Empty_FilteredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Empty_FilteredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_empty_filtered(inputs)
	if (locale === "cs") return __cs.media_empty_filtered(inputs)
	return __en.media_empty_filtered(inputs)
});
/**
* | output |
* | --- |
* | "No media yet" |
*
* @param {Media_Empty_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_empty_title = /** @type {((inputs?: Media_Empty_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Empty_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_empty_title(inputs)
	if (locale === "cs") return __cs.media_empty_title(inputs)
	return __en.media_empty_title(inputs)
});
/**
* | output |
* | --- |
* | "The stored file is damaged or missing. If you still have it, add it to a post again. It then comes back here and in every post that uses it." |
*
* @param {Media_File_DamagedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_file_damaged = /** @type {((inputs?: Media_File_DamagedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_File_DamagedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_file_damaged(inputs)
	if (locale === "cs") return __cs.media_file_damaged(inputs)
	return __en.media_file_damaged(inputs)
});
/**
* | output |
* | --- |
* | "All" |
*
* @param {Media_Filter_AllInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_filter_all = /** @type {((inputs?: Media_Filter_AllInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Filter_AllInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_filter_all(inputs)
	if (locale === "cs") return __cs.media_filter_all(inputs)
	return __en.media_filter_all(inputs)
});
/**
* | output |
* | --- |
* | "Images" |
*
* @param {Media_Filter_ImagesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_filter_images = /** @type {((inputs?: Media_Filter_ImagesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Filter_ImagesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_filter_images(inputs)
	if (locale === "cs") return __cs.media_filter_images(inputs)
	return __en.media_filter_images(inputs)
});
/**
* | output |
* | --- |
* | "Show" |
*
* @param {Media_Filter_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_filter_label = /** @type {((inputs?: Media_Filter_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Filter_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_filter_label(inputs)
	if (locale === "cs") return __cs.media_filter_label(inputs)
	return __en.media_filter_label(inputs)
});
/**
* | output |
* | --- |
* | "Videos" |
*
* @param {Media_Filter_VideosInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_filter_videos = /** @type {((inputs?: Media_Filter_VideosInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Filter_VideosInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_filter_videos(inputs)
	if (locale === "cs") return __cs.media_filter_videos(inputs)
	return __en.media_filter_videos(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "Used in {count} post" |
* | * | "Used in {count} posts" |
*
* @param {Media_In_UseInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_in_use = /** @type {((inputs: Media_In_UseInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_In_UseInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_in_use(inputs)
	if (locale === "cs") return __cs.media_in_use(inputs)
	return __en.media_in_use(inputs)
});
/**
* | output |
* | --- |
* | "A post still uses this file, so it can't be deleted." |
*
* @param {Media_In_Use_ErrorInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_in_use_error = /** @type {((inputs?: Media_In_Use_ErrorInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_In_Use_ErrorInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_in_use_error(inputs)
	if (locale === "cs") return __cs.media_in_use_error(inputs)
	return __en.media_in_use_error(inputs)
});
/**
* | output |
* | --- |
* | "Choose “Keep” if this video file must never be deleted after publishing." |
*
* @param {Media_Keep_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_keep_hint = /** @type {((inputs?: Media_Keep_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Keep_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_keep_hint(inputs)
	if (locale === "cs") return __cs.media_keep_hint(inputs)
	return __en.media_keep_hint(inputs)
});
/**
* | output |
* | --- |
* | "Image" |
*
* @param {Media_Kind_ImageInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_kind_image = /** @type {((inputs?: Media_Kind_ImageInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Kind_ImageInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_kind_image(inputs)
	if (locale === "cs") return __cs.media_kind_image(inputs)
	return __en.media_kind_image(inputs)
});
/**
* | output |
* | --- |
* | "Video" |
*
* @param {Media_Kind_VideoInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_kind_video = /** @type {((inputs?: Media_Kind_VideoInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Kind_VideoInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_kind_video(inputs)
	if (locale === "cs") return __cs.media_kind_video(inputs)
	return __en.media_kind_video(inputs)
});
/**
* | output |
* | --- |
* | "This video isn't in the media library any more" |
*
* @param {Media_Link_GoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_link_gone = /** @type {((inputs?: Media_Link_GoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Link_GoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_link_gone(inputs)
	if (locale === "cs") return __cs.media_link_gone(inputs)
	return __en.media_link_gone(inputs)
});
/**
* | output |
* | --- |
* | "Load more" |
*
* @param {Media_Load_MoreInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_load_more = /** @type {((inputs?: Media_Load_MoreInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Load_MoreInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_load_more(inputs)
	if (locale === "cs") return __cs.media_load_more(inputs)
	return __en.media_load_more(inputs)
});
/**
* | output |
* | --- |
* | "Image uploaded {date}" |
*
* @param {Media_Open_ImageInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_open_image = /** @type {((inputs: Media_Open_ImageInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Open_ImageInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_open_image(inputs)
	if (locale === "cs") return __cs.media_open_image(inputs)
	return __en.media_open_image(inputs)
});
/**
* | output |
* | --- |
* | "Video uploaded {date}" |
*
* @param {Media_Open_VideoInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_open_video = /** @type {((inputs: Media_Open_VideoInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Open_VideoInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_open_video(inputs)
	if (locale === "cs") return __cs.media_open_video(inputs)
	return __en.media_open_video(inputs)
});
/**
* | output |
* | --- |
* | "Size" |
*
* @param {Media_SizeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_size = /** @type {((inputs?: Media_SizeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_SizeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_size(inputs)
	if (locale === "cs") return __cs.media_size(inputs)
	return __en.media_size(inputs)
});
/**
* | output |
* | --- |
* | "Processing" |
*
* @param {Media_State_ProcessingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_state_processing = /** @type {((inputs?: Media_State_ProcessingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_State_ProcessingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_state_processing(inputs)
	if (locale === "cs") return __cs.media_state_processing(inputs)
	return __en.media_state_processing(inputs)
});
/**
* | output |
* | --- |
* | "Rejected" |
*
* @param {Media_State_RejectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_state_rejected = /** @type {((inputs?: Media_State_RejectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_State_RejectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_state_rejected(inputs)
	if (locale === "cs") return __cs.media_state_rejected(inputs)
	return __en.media_state_rejected(inputs)
});
/**
* | output |
* | --- |
* | "Images and videos uploaded to this workspace." |
*
* @param {Media_SubtitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_subtitle = /** @type {((inputs?: Media_SubtitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_SubtitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_subtitle(inputs)
	if (locale === "cs") return __cs.media_subtitle(inputs)
	return __en.media_subtitle(inputs)
});
/**
* | output |
* | --- |
* | "Media library" |
*
* @param {Media_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_title = /** @type {((inputs?: Media_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_title(inputs)
	if (locale === "cs") return __cs.media_title(inputs)
	return __en.media_title(inputs)
});
/**
* | output |
* | --- |
* | "Type" |
*
* @param {Media_TypeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_type = /** @type {((inputs?: Media_TypeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_TypeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_type(inputs)
	if (locale === "cs") return __cs.media_type(inputs)
	return __en.media_type(inputs)
});
/**
* | output |
* | --- |
* | "Uploaded" |
*
* @param {Media_UploadedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_uploaded = /** @type {((inputs?: Media_UploadedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_UploadedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_uploaded(inputs)
	if (locale === "cs") return __cs.media_uploaded(inputs)
	return __en.media_uploaded(inputs)
});
/**
* | output |
* | --- |
* | "No post uses this file." |
*
* @param {Media_Usage_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_usage_none = /** @type {((inputs?: Media_Usage_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Usage_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_usage_none(inputs)
	if (locale === "cs") return __cs.media_usage_none(inputs)
	return __en.media_usage_none(inputs)
});
/**
* | output |
* | --- |
* | "Scheduled for {when}" |
*
* @param {Media_Usage_ScheduledInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_usage_scheduled = /** @type {((inputs: Media_Usage_ScheduledInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Usage_ScheduledInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_usage_scheduled(inputs)
	if (locale === "cs") return __cs.media_usage_scheduled(inputs)
	return __en.media_usage_scheduled(inputs)
});
/**
* | output |
* | --- |
* | "Used in" |
*
* @param {Media_Usage_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_usage_title = /** @type {((inputs?: Media_Usage_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Usage_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_usage_title(inputs)
	if (locale === "cs") return __cs.media_usage_title(inputs)
	return __en.media_usage_title(inputs)
});
/**
* | output |
* | --- |
* | "Untitled post" |
*
* @param {Media_Usage_UntitledInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_usage_untitled = /** @type {((inputs?: Media_Usage_UntitledInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Usage_UntitledInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_usage_untitled(inputs)
	if (locale === "cs") return __cs.media_usage_untitled(inputs)
	return __en.media_usage_untitled(inputs)
});
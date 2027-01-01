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
import * as __paraglideRegistry from "../registry.js"


export const media_ai_badge = /** @type {(inputs: Media_Ai_BadgeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`AI-generated`)
};

export const media_ai_locked = /** @type {(inputs: Media_Ai_LockedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The label stays: an API key or agent uploaded or labelled this file.`)
};

export const media_ai_remove = /** @type {(inputs: Media_Ai_RemoveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Remove AI label`)
};

export const media_ai_removed = /** @type {(inputs: Media_Ai_RemovedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`AI label removed.`)
};

export const media_alt_hint = /** @type {(inputs: Media_Alt_HintInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`New posts start with this description. Posts that already use the file keep their own. Up to ${i?.count} character.`);
	return /** @type {LocalizedString} */ (`New posts start with this description. Posts that already use the file keep their own. Up to ${i?.count} characters.`)
};

export const media_alt_label = /** @type {(inputs: Media_Alt_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Alt text`)
};

export const media_alt_save = /** @type {(inputs: Media_Alt_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Save alt text`)
};

export const media_alt_saved = /** @type {(inputs: Media_Alt_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Alt text saved.`)
};

export const media_brand_again = /** @type {(inputs: Media_Brand_AgainInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Make again with a change`)
};

export const media_brand_agent_words = /** @type {(inputs: Media_Brand_Agent_WordsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`An agent wrote words in this image, so a post that uses the new one needs a person's approval.`)
};

export const media_brand_background = /** @type {(inputs: Media_Brand_BackgroundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Background`)
};

export const media_brand_brand = /** @type {(inputs: Media_Brand_BrandInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Brand`)
};

export const media_brand_color_accent = /** @type {(inputs: Media_Brand_Color_AccentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Accent color`)
};

export const media_brand_color_dark = /** @type {(inputs: Media_Brand_Color_DarkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Dark color`)
};

export const media_brand_color_light = /** @type {(inputs: Media_Brand_Color_LightInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Light color`)
};

export const media_brand_color_main = /** @type {(inputs: Media_Brand_Color_MainInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Main color`)
};

export const media_brand_contrast = /** @type {(inputs: Media_Brand_ContrastInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text is hard to read on this background. Choose another one.`)
};

export const media_brand_failed = /** @type {(inputs: Media_Brand_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The image can't be drawn right now. Try again shortly.`)
};

export const media_brand_format = /** @type {(inputs: Media_Brand_FormatInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Format`)
};

export const media_brand_format_landscape = /** @type {(inputs: Media_Brand_Format_LandscapeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Landscape`)
};

export const media_brand_format_portrait = /** @type {(inputs: Media_Brand_Format_PortraitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Portrait`)
};

export const media_brand_format_square = /** @type {(inputs: Media_Brand_Format_SquareInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Square`)
};

export const media_brand_format_story = /** @type {(inputs: Media_Brand_Format_StoryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Story`)
};

export const media_brand_gone = /** @type {(inputs: Media_Brand_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The brand of this image is archived or has no style any more. Choose the brand the new image is for.`)
};

export const media_brand_intro = /** @type {(inputs: Media_Brand_IntroInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Choose a layout and write the texts. The logo, colors and fonts come from the brand's style.`)
};

export const media_brand_layout = /** @type {(inputs: Media_Brand_LayoutInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Layout`)
};

export const media_brand_layout_event = /** @type {(inputs: Media_Brand_Layout_EventInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Event`)
};

export const media_brand_layout_headline = /** @type {(inputs: Media_Brand_Layout_HeadlineInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Headline`)
};

export const media_brand_layout_list = /** @type {(inputs: Media_Brand_Layout_ListInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`List`)
};

export const media_brand_layout_number = /** @type {(inputs: Media_Brand_Layout_NumberInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Number`)
};

export const media_brand_layout_photo = /** @type {(inputs: Media_Brand_Layout_PhotoInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Photo`)
};

export const media_brand_layout_product = /** @type {(inputs: Media_Brand_Layout_ProductInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Product`)
};

export const media_brand_layout_quote = /** @type {(inputs: Media_Brand_Layout_QuoteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Quote`)
};

export const media_brand_logo_damaged = /** @type {(inputs: Media_Brand_Logo_DamagedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The stored file of the brand's logo is damaged or missing. Owners and admins can upload the logo again in Settings → Brands.`)
};

export const media_brand_made = /** @type {(inputs: Media_Brand_MadeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The image is in the media library.`)
};

export const media_brand_make = /** @type {(inputs: Media_Brand_MakeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Make a brand image`)
};

export const media_brand_none = /** @type {(inputs: Media_Brand_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No brand has a style yet. Owners and admins set it up in Settings → Brands.`)
};

export const media_brand_none_link = /** @type {(inputs: Media_Brand_None_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Go to brands`)
};

export const media_brand_optional = /** @type {(inputs: Media_Brand_OptionalInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.label} (optional)`)
};

export const media_brand_photo = /** @type {(inputs: Media_Brand_PhotoInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Photo`)
};

export const media_brand_photo_ai = /** @type {(inputs: Media_Brand_Photo_AiInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The photo I upload was made with AI`)
};

export const media_brand_photo_current = /** @type {(inputs: Media_Brand_Photo_CurrentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Photo used before`)
};

export const media_brand_photo_damaged = /** @type {(inputs: Media_Brand_Photo_DamagedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The stored file of this photo is damaged or missing. Upload it again or choose another one.`)
};

export const media_brand_photo_empty = /** @type {(inputs: Media_Brand_Photo_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No images in the library yet.`)
};

export const media_brand_photo_gone = /** @type {(inputs: Media_Brand_Photo_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This photo can't be used any more. Choose another one.`)
};

export const media_brand_photo_none = /** @type {(inputs: Media_Brand_Photo_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No photo`)
};

export const media_brand_photo_of = /** @type {(inputs: Media_Brand_Photo_OfInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Photo uploaded ${i?.date}`)
};

export const media_brand_photo_size = /** @type {(inputs: Media_Brand_Photo_SizeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The photo is larger than 8 MB.`)
};

export const media_brand_photo_type = /** @type {(inputs: Media_Brand_Photo_TypeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Choose a JPEG, PNG or WebP image.`)
};

export const media_brand_photo_upload = /** @type {(inputs: Media_Brand_Photo_UploadInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Upload a photo`)
};

export const media_brand_photo_uploading = /** @type {(inputs: Media_Brand_Photo_UploadingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uploading…`)
};

export const media_brand_pick = /** @type {(inputs: Media_Brand_PickInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Choose a brand`)
};

export const media_brand_preview = /** @type {(inputs: Media_Brand_PreviewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Preview`)
};

export const media_brand_preview_alt = /** @type {(inputs: Media_Brand_Preview_AltInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Preview of the brand image`)
};

export const media_brand_style_changed = /** @type {(inputs: Media_Brand_Style_ChangedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The brand's style has changed. Close this window and open it again.`)
};

export const media_brand_submit = /** @type {(inputs: Media_Brand_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Add to library`)
};

export const media_brand_submitting = /** @type {(inputs: Media_Brand_SubmittingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Making the image…`)
};

export const media_brand_text_character = /** @type {(inputs: Media_Brand_Text_CharacterInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The brand's font doesn't have the character “${i?.character}”.`)
};

export const media_brand_text_date = /** @type {(inputs: Media_Brand_Text_DateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Date`)
};

export const media_brand_text_headline = /** @type {(inputs: Media_Brand_Text_HeadlineInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Headline`)
};

export const media_brand_text_label = /** @type {(inputs: Media_Brand_Text_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Label`)
};

export const media_brand_text_long = /** @type {(inputs: Media_Brand_Text_LongInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Too long for this layout. Characters that fit: ${i?.limit}.`)
};

export const media_brand_text_missing = /** @type {(inputs: Media_Brand_Text_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Write something here.`)
};

export const media_brand_text_name = /** @type {(inputs: Media_Brand_Text_NameInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Name`)
};

export const media_brand_text_number = /** @type {(inputs: Media_Brand_Text_NumberInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Number`)
};

export const media_brand_text_place = /** @type {(inputs: Media_Brand_Text_PlaceInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Place`)
};

export const media_brand_text_point = /** @type {(inputs: Media_Brand_Text_PointInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Point ${i?.number}`)
};

export const media_brand_text_price = /** @type {(inputs: Media_Brand_Text_PriceInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Price`)
};

export const media_brand_text_product = /** @type {(inputs: Media_Brand_Text_ProductInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Product name`)
};

export const media_brand_text_quote = /** @type {(inputs: Media_Brand_Text_QuoteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Quote`)
};

export const media_brand_text_role = /** @type {(inputs: Media_Brand_Text_RoleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Role`)
};

export const media_brand_text_source = /** @type {(inputs: Media_Brand_Text_SourceInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Source`)
};

export const media_brand_text_text = /** @type {(inputs: Media_Brand_Text_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text`)
};

export const media_brand_text_time = /** @type {(inputs: Media_Brand_Text_TimeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Time`)
};

export const media_brand_text_title = /** @type {(inputs: Media_Brand_Text_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Title`)
};

export const media_create_post = /** @type {(inputs: Media_Create_PostInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Create post with this image`)
};

export const media_create_post_unsaved = /** @type {(inputs: Media_Create_Post_UnsavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Save the alt text first, so the post gets it.`)
};

export const media_delete = /** @type {(inputs: Media_DeleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Delete`)
};

export const media_delete_body = /** @type {(inputs: Media_Delete_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Delete this file? It leaves the library now, and its data is erased after 30 days.`)
};

export const media_delete_confirm = /** @type {(inputs: Media_Delete_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Delete file`)
};

export const media_deleted = /** @type {(inputs: Media_DeletedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`File deleted.`)
};

export const media_dimensions = /** @type {(inputs: Media_DimensionsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Dimensions`)
};

export const media_dimensions_value = /** @type {(inputs: Media_Dimensions_ValueInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.width} × ${i?.height} px`)
};

export const media_duration = /** @type {(inputs: Media_DurationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Duration`)
};

export const media_empty_body = /** @type {(inputs: Media_Empty_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Images and videos you add to posts appear here.`)
};

export const media_empty_filtered = /** @type {(inputs: Media_Empty_FilteredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nothing of this kind yet.`)
};

export const media_empty_title = /** @type {(inputs: Media_Empty_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No media yet`)
};

export const media_file_damaged = /** @type {(inputs: Media_File_DamagedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The stored file is damaged or missing. If you still have it, add it to a post again. It then comes back here and in every post that uses it.`)
};

export const media_filter_all = /** @type {(inputs: Media_Filter_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`All`)
};

export const media_filter_images = /** @type {(inputs: Media_Filter_ImagesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Images`)
};

export const media_filter_label = /** @type {(inputs: Media_Filter_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Show`)
};

export const media_filter_videos = /** @type {(inputs: Media_Filter_VideosInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Videos`)
};

export const media_in_use = /** @type {(inputs: Media_In_UseInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Used in ${i?.count} post`);
	return /** @type {LocalizedString} */ (`Used in ${i?.count} posts`)
};

export const media_in_use_error = /** @type {(inputs: Media_In_Use_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A post still uses this file, so it can't be deleted.`)
};

export const media_keep_hint = /** @type {(inputs: Media_Keep_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Choose “Keep” if this video file must never be deleted after publishing.`)
};

export const media_kind_image = /** @type {(inputs: Media_Kind_ImageInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Image`)
};

export const media_kind_video = /** @type {(inputs: Media_Kind_VideoInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video`)
};

export const media_link_gone = /** @type {(inputs: Media_Link_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This video isn't in the media library any more`)
};

export const media_load_more = /** @type {(inputs: Media_Load_MoreInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Load more`)
};

export const media_open_image = /** @type {(inputs: Media_Open_ImageInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Image uploaded ${i?.date}`)
};

export const media_open_video = /** @type {(inputs: Media_Open_VideoInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Video uploaded ${i?.date}`)
};

export const media_size = /** @type {(inputs: Media_SizeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Size`)
};

export const media_state_processing = /** @type {(inputs: Media_State_ProcessingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Processing`)
};

export const media_state_rejected = /** @type {(inputs: Media_State_RejectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Rejected`)
};

export const media_subtitle = /** @type {(inputs: Media_SubtitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Images and videos uploaded to this workspace.`)
};

export const media_title = /** @type {(inputs: Media_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Media library`)
};

export const media_type = /** @type {(inputs: Media_TypeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Type`)
};

export const media_uploaded = /** @type {(inputs: Media_UploadedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uploaded`)
};

export const media_usage_none = /** @type {(inputs: Media_Usage_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No post uses this file.`)
};

export const media_usage_scheduled = /** @type {(inputs: Media_Usage_ScheduledInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Scheduled for ${i?.when}`)
};

export const media_usage_title = /** @type {(inputs: Media_Usage_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Used in`)
};

export const media_usage_untitled = /** @type {(inputs: Media_Usage_UntitledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Untitled post`)
};
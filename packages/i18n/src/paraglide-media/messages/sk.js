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
	return /** @type {LocalizedString} */ (`Vytvorené pomocou AI`)
};

export const media_ai_locked = /** @type {(inputs: Media_Ai_LockedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Označenie zostáva: súbor nahral alebo označil API kľúč či agent.`)
};

export const media_ai_remove = /** @type {(inputs: Media_Ai_RemoveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odstrániť označenie AI`)
};

export const media_ai_removed = /** @type {(inputs: Media_Ai_RemovedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Označenie AI je odstránené.`)
};

export const media_alt_hint = /** @type {(inputs: Media_Alt_HintInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Nové príspevky začnú s týmto opisom. Príspevky, ktoré súbor už používajú, si ponechajú svoj. Najviac ${i?.count} znak.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Nové príspevky začnú s týmto opisom. Príspevky, ktoré súbor už používajú, si ponechajú svoj. Najviac ${i?.count} znaky.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Nové príspevky začnú s týmto opisom. Príspevky, ktoré súbor už používajú, si ponechajú svoj. Najviac ${i?.count} znaku.`);
	return /** @type {LocalizedString} */ (`Nové príspevky začnú s týmto opisom. Príspevky, ktoré súbor už používajú, si ponechajú svoj. Najviac ${i?.count} znakov.`)
};

export const media_alt_label = /** @type {(inputs: Media_Alt_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Alternatívny text`)
};

export const media_alt_save = /** @type {(inputs: Media_Alt_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uložiť alternatívny text`)
};

export const media_alt_saved = /** @type {(inputs: Media_Alt_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Alternatívny text je uložený.`)
};

export const media_brand_again = /** @type {(inputs: Media_Brand_AgainInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vytvoriť znova so zmenou`)
};

export const media_brand_agent_words = /** @type {(inputs: Media_Brand_Agent_WordsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Slová v tomto obrázku písal agent, preto príspevok s novým obrázkom potrebuje schválenie od človeka.`)
};

export const media_brand_background = /** @type {(inputs: Media_Brand_BackgroundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pozadie`)
};

export const media_brand_brand = /** @type {(inputs: Media_Brand_BrandInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Značka`)
};

export const media_brand_color_accent = /** @type {(inputs: Media_Brand_Color_AccentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Doplnková farba`)
};

export const media_brand_color_dark = /** @type {(inputs: Media_Brand_Color_DarkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tmavá farba`)
};

export const media_brand_color_light = /** @type {(inputs: Media_Brand_Color_LightInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Svetlá farba`)
};

export const media_brand_color_main = /** @type {(inputs: Media_Brand_Color_MainInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hlavná farba`)
};

export const media_brand_contrast = /** @type {(inputs: Media_Brand_ContrastInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text sa na tomto pozadí ťažko číta. Vyberte iné.`)
};

export const media_brand_failed = /** @type {(inputs: Media_Brand_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obrázok sa teraz nedá nakresliť. Skúste to o chvíľu znova.`)
};

export const media_brand_format = /** @type {(inputs: Media_Brand_FormatInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Formát`)
};

export const media_brand_format_landscape = /** @type {(inputs: Media_Brand_Format_LandscapeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Na šírku`)
};

export const media_brand_format_portrait = /** @type {(inputs: Media_Brand_Format_PortraitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Na výšku`)
};

export const media_brand_format_square = /** @type {(inputs: Media_Brand_Format_SquareInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Štvorec`)
};

export const media_brand_format_story = /** @type {(inputs: Media_Brand_Format_StoryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príbeh`)
};

export const media_brand_gone = /** @type {(inputs: Media_Brand_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Značka tohto obrázka je archivovaná alebo už nemá štýl. Vyberte značku, pre ktorú je nový obrázok.`)
};

export const media_brand_intro = /** @type {(inputs: Media_Brand_IntroInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyberte rozloženie a napíšte texty. Logo, farby a písma sa vezmú zo štýlu značky.`)
};

export const media_brand_layout = /** @type {(inputs: Media_Brand_LayoutInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Rozloženie`)
};

export const media_brand_layout_event = /** @type {(inputs: Media_Brand_Layout_EventInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Udalosť`)
};

export const media_brand_layout_headline = /** @type {(inputs: Media_Brand_Layout_HeadlineInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Titulok`)
};

export const media_brand_layout_list = /** @type {(inputs: Media_Brand_Layout_ListInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zoznam`)
};

export const media_brand_layout_number = /** @type {(inputs: Media_Brand_Layout_NumberInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Číslo`)
};

export const media_brand_layout_photo = /** @type {(inputs: Media_Brand_Layout_PhotoInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Fotka`)
};

export const media_brand_layout_product = /** @type {(inputs: Media_Brand_Layout_ProductInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Produkt`)
};

export const media_brand_layout_quote = /** @type {(inputs: Media_Brand_Layout_QuoteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Citát`)
};

export const media_brand_logo_damaged = /** @type {(inputs: Media_Brand_Logo_DamagedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uložený súbor loga tejto značky je poškodený alebo chýba. Vlastníci a správcovia môžu nahrať logo znova v časti Nastavenia → Značky.`)
};

export const media_brand_made = /** @type {(inputs: Media_Brand_MadeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obrázok je v knižnici médií.`)
};

export const media_brand_make = /** @type {(inputs: Media_Brand_MakeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vytvoriť obrázok značky`)
};

export const media_brand_none = /** @type {(inputs: Media_Brand_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatiaľ nemá štýl žiadna značka. Nastavujú ho vlastníci a správcovia v časti Nastavenia → Značky.`)
};

export const media_brand_none_link = /** @type {(inputs: Media_Brand_None_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Prejsť na značky`)
};

export const media_brand_optional = /** @type {(inputs: Media_Brand_OptionalInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.label} (nepovinné)`)
};

export const media_brand_photo = /** @type {(inputs: Media_Brand_PhotoInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Fotka`)
};

export const media_brand_photo_ai = /** @type {(inputs: Media_Brand_Photo_AiInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Fotka, ktorú nahrávam, vznikla pomocou AI`)
};

export const media_brand_photo_current = /** @type {(inputs: Media_Brand_Photo_CurrentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Predtým použitá fotka`)
};

export const media_brand_photo_damaged = /** @type {(inputs: Media_Brand_Photo_DamagedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uložený súbor tejto fotky je poškodený alebo chýba. Nahrajte ju znova alebo vyberte inú.`)
};

export const media_brand_photo_empty = /** @type {(inputs: Media_Brand_Photo_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V knižnici zatiaľ nie sú žiadne obrázky.`)
};

export const media_brand_photo_gone = /** @type {(inputs: Media_Brand_Photo_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Túto fotku už nemožno použiť. Vyberte inú.`)
};

export const media_brand_photo_none = /** @type {(inputs: Media_Brand_Photo_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bez fotky`)
};

export const media_brand_photo_of = /** @type {(inputs: Media_Brand_Photo_OfInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Fotka nahraná ${i?.date}`)
};

export const media_brand_photo_size = /** @type {(inputs: Media_Brand_Photo_SizeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Fotka má viac než 8 MB.`)
};

export const media_brand_photo_type = /** @type {(inputs: Media_Brand_Photo_TypeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyberte obrázok JPEG, PNG alebo WebP.`)
};

export const media_brand_photo_upload = /** @type {(inputs: Media_Brand_Photo_UploadInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nahrať fotku`)
};

export const media_brand_photo_uploading = /** @type {(inputs: Media_Brand_Photo_UploadingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nahráva sa…`)
};

export const media_brand_pick = /** @type {(inputs: Media_Brand_PickInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyberte značku`)
};

export const media_brand_preview = /** @type {(inputs: Media_Brand_PreviewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Náhľad`)
};

export const media_brand_preview_alt = /** @type {(inputs: Media_Brand_Preview_AltInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Náhľad obrázka značky`)
};

export const media_brand_style_changed = /** @type {(inputs: Media_Brand_Style_ChangedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Štýl značky sa zmenil. Zatvorte toto okno a otvorte ho znova.`)
};

export const media_brand_submit = /** @type {(inputs: Media_Brand_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pridať do knižnice`)
};

export const media_brand_submitting = /** @type {(inputs: Media_Brand_SubmittingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vytvára sa obrázok…`)
};

export const media_brand_text_character = /** @type {(inputs: Media_Brand_Text_CharacterInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Písmo značky nemá znak „${i?.character}“.`)
};

export const media_brand_text_date = /** @type {(inputs: Media_Brand_Text_DateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Dátum`)
};

export const media_brand_text_headline = /** @type {(inputs: Media_Brand_Text_HeadlineInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Titulok`)
};

export const media_brand_text_label = /** @type {(inputs: Media_Brand_Text_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Označenie`)
};

export const media_brand_text_long = /** @type {(inputs: Media_Brand_Text_LongInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Text je na toto rozloženie pridlhý. Počet znakov, ktoré sa zmestia: ${i?.limit}.`)
};

export const media_brand_text_missing = /** @type {(inputs: Media_Brand_Text_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Niečo sem napíšte.`)
};

export const media_brand_text_name = /** @type {(inputs: Media_Brand_Text_NameInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Meno`)
};

export const media_brand_text_number = /** @type {(inputs: Media_Brand_Text_NumberInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Číslo`)
};

export const media_brand_text_place = /** @type {(inputs: Media_Brand_Text_PlaceInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Miesto`)
};

export const media_brand_text_point = /** @type {(inputs: Media_Brand_Text_PointInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Bod ${i?.number}`)
};

export const media_brand_text_price = /** @type {(inputs: Media_Brand_Text_PriceInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cena`)
};

export const media_brand_text_product = /** @type {(inputs: Media_Brand_Text_ProductInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Názov produktu`)
};

export const media_brand_text_quote = /** @type {(inputs: Media_Brand_Text_QuoteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Citát`)
};

export const media_brand_text_role = /** @type {(inputs: Media_Brand_Text_RoleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Funkcia`)
};

export const media_brand_text_source = /** @type {(inputs: Media_Brand_Text_SourceInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zdroj`)
};

export const media_brand_text_text = /** @type {(inputs: Media_Brand_Text_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text`)
};

export const media_brand_text_time = /** @type {(inputs: Media_Brand_Text_TimeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čas`)
};

export const media_brand_text_title = /** @type {(inputs: Media_Brand_Text_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Názov`)
};

export const media_create_post = /** @type {(inputs: Media_Create_PostInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vytvoriť príspevok s týmto obrázkom`)
};

export const media_create_post_unsaved = /** @type {(inputs: Media_Create_Post_UnsavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Najprv uložte alternatívny text, aby ho príspevok dostal.`)
};

export const media_delete = /** @type {(inputs: Media_DeleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vymazať`)
};

export const media_delete_body = /** @type {(inputs: Media_Delete_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vymazať tento súbor? Z knižnice zmizne hneď a jeho dáta sa zmažú po 30 dňoch.`)
};

export const media_delete_confirm = /** @type {(inputs: Media_Delete_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vymazať súbor`)
};

export const media_deleted = /** @type {(inputs: Media_DeletedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Súbor je vymazaný.`)
};

export const media_dimensions = /** @type {(inputs: Media_DimensionsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Rozmery`)
};

export const media_dimensions_value = /** @type {(inputs: Media_Dimensions_ValueInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.width} × ${i?.height} px`)
};

export const media_duration = /** @type {(inputs: Media_DurationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Dĺžka`)
};

export const media_empty_body = /** @type {(inputs: Media_Empty_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obrázky a videá, ktoré pridáte do príspevkov, sa zobrazia tu.`)
};

export const media_empty_filtered = /** @type {(inputs: Media_Empty_FilteredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tohto druhu tu zatiaľ nič nie je.`)
};

export const media_empty_title = /** @type {(inputs: Media_Empty_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatiaľ tu nie sú žiadne médiá`)
};

export const media_file_damaged = /** @type {(inputs: Media_File_DamagedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uložený súbor je poškodený alebo chýba. Ak ho ešte máte, pridajte ho znova do niektorého príspevku. Vráti sa sem aj do každého príspevku, ktorý ho používa.`)
};

export const media_filter_all = /** @type {(inputs: Media_Filter_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Všetko`)
};

export const media_filter_images = /** @type {(inputs: Media_Filter_ImagesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obrázky`)
};

export const media_filter_label = /** @type {(inputs: Media_Filter_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobraziť`)
};

export const media_filter_videos = /** @type {(inputs: Media_Filter_VideosInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Videá`)
};

export const media_in_use = /** @type {(inputs: Media_In_UseInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Použité v ${i?.count} príspevku`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Použité v ${i?.count} príspevkoch`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Použité v ${i?.count} príspevku`);
	return /** @type {LocalizedString} */ (`Použité v ${i?.count} príspevkoch`)
};

export const media_in_use_error = /** @type {(inputs: Media_In_Use_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Súbor ešte používa niektorý príspevok, preto sa nedá vymazať.`)
};

export const media_keep_hint = /** @type {(inputs: Media_Keep_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak sa súbor tohto videa nemá po uverejnení nikdy vymazať, zvoľte „Ponechať“.`)
};

export const media_kind_image = /** @type {(inputs: Media_Kind_ImageInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obrázok`)
};

export const media_kind_video = /** @type {(inputs: Media_Kind_VideoInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video`)
};

export const media_link_gone = /** @type {(inputs: Media_Link_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Toto video už nie je v knižnici médií`)
};

export const media_load_more = /** @type {(inputs: Media_Load_MoreInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Načítať ďalšie`)
};

export const media_open_image = /** @type {(inputs: Media_Open_ImageInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Obrázok nahraný ${i?.date}`)
};

export const media_open_video = /** @type {(inputs: Media_Open_VideoInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Video nahrané ${i?.date}`)
};

export const media_size = /** @type {(inputs: Media_SizeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Veľkosť`)
};

export const media_state_processing = /** @type {(inputs: Media_State_ProcessingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Spracúva sa`)
};

export const media_state_rejected = /** @type {(inputs: Media_State_RejectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odmietnuté`)
};

export const media_subtitle = /** @type {(inputs: Media_SubtitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obrázky a videá nahrané do tohto pracovného priestoru.`)
};

export const media_title = /** @type {(inputs: Media_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Knižnica médií`)
};

export const media_type = /** @type {(inputs: Media_TypeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Typ`)
};

export const media_uploaded = /** @type {(inputs: Media_UploadedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nahrané`)
};

export const media_usage_none = /** @type {(inputs: Media_Usage_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento súbor nepoužíva žiadny príspevok.`)
};

export const media_usage_scheduled = /** @type {(inputs: Media_Usage_ScheduledInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Naplánované na ${i?.when}`)
};

export const media_usage_title = /** @type {(inputs: Media_Usage_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Použité v`)
};

export const media_usage_untitled = /** @type {(inputs: Media_Usage_UntitledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok bez názvu`)
};
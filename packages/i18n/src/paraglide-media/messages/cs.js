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
	return /** @type {LocalizedString} */ (`Vytvořeno pomocí AI`)
};

export const media_ai_locked = /** @type {(inputs: Media_Ai_LockedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Označení zůstává: soubor nahrál nebo označil API klíč či agent.`)
};

export const media_ai_remove = /** @type {(inputs: Media_Ai_RemoveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odebrat označení AI`)
};

export const media_ai_removed = /** @type {(inputs: Media_Ai_RemovedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Označení AI je odebrané.`)
};

export const media_alt_hint = /** @type {(inputs: Media_Alt_HintInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Nové příspěvky začnou s tímto popisem. Příspěvky, které soubor už používají, si nechají ten svůj. Nejvýš ${i?.count} znak.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Nové příspěvky začnou s tímto popisem. Příspěvky, které soubor už používají, si nechají ten svůj. Nejvýš ${i?.count} znaky.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Nové příspěvky začnou s tímto popisem. Příspěvky, které soubor už používají, si nechají ten svůj. Nejvýš ${i?.count} znaku.`);
	return /** @type {LocalizedString} */ (`Nové příspěvky začnou s tímto popisem. Příspěvky, které soubor už používají, si nechají ten svůj. Nejvýš ${i?.count} znaků.`)
};

export const media_alt_label = /** @type {(inputs: Media_Alt_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Alternativní text`)
};

export const media_alt_save = /** @type {(inputs: Media_Alt_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uložit alternativní text`)
};

export const media_alt_saved = /** @type {(inputs: Media_Alt_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Alternativní text je uložený.`)
};

export const media_brand_again = /** @type {(inputs: Media_Brand_AgainInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vytvořit znovu se změnou`)
};

export const media_brand_agent_words = /** @type {(inputs: Media_Brand_Agent_WordsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Slova v tomto obrázku psal agent, proto příspěvek s novým obrázkem potřebuje schválení od člověka.`)
};

export const media_brand_background = /** @type {(inputs: Media_Brand_BackgroundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pozadí`)
};

export const media_brand_brand = /** @type {(inputs: Media_Brand_BrandInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Značka`)
};

export const media_brand_color_accent = /** @type {(inputs: Media_Brand_Color_AccentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Doplňková barva`)
};

export const media_brand_color_dark = /** @type {(inputs: Media_Brand_Color_DarkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tmavá barva`)
};

export const media_brand_color_light = /** @type {(inputs: Media_Brand_Color_LightInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Světlá barva`)
};

export const media_brand_color_main = /** @type {(inputs: Media_Brand_Color_MainInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hlavní barva`)
};

export const media_brand_contrast = /** @type {(inputs: Media_Brand_ContrastInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text se na tomto pozadí špatně čte. Vyberte jiné.`)
};

export const media_brand_failed = /** @type {(inputs: Media_Brand_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obrázek teď nejde nakreslit. Zkuste to za chvíli znovu.`)
};

export const media_brand_format = /** @type {(inputs: Media_Brand_FormatInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Formát`)
};

export const media_brand_format_landscape = /** @type {(inputs: Media_Brand_Format_LandscapeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Na šířku`)
};

export const media_brand_format_portrait = /** @type {(inputs: Media_Brand_Format_PortraitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Na výšku`)
};

export const media_brand_format_square = /** @type {(inputs: Media_Brand_Format_SquareInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čtverec`)
};

export const media_brand_format_story = /** @type {(inputs: Media_Brand_Format_StoryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příběh`)
};

export const media_brand_gone = /** @type {(inputs: Media_Brand_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Značka tohoto obrázku je archivovaná nebo už nemá styl. Vyberte značku, pro kterou je nový obrázek.`)
};

export const media_brand_intro = /** @type {(inputs: Media_Brand_IntroInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyberte rozvržení a napište texty. Logo, barvy a písma se vezmou ze stylu značky.`)
};

export const media_brand_layout = /** @type {(inputs: Media_Brand_LayoutInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Rozvržení`)
};

export const media_brand_layout_event = /** @type {(inputs: Media_Brand_Layout_EventInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Událost`)
};

export const media_brand_layout_headline = /** @type {(inputs: Media_Brand_Layout_HeadlineInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Titulek`)
};

export const media_brand_layout_list = /** @type {(inputs: Media_Brand_Layout_ListInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Seznam`)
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
	return /** @type {LocalizedString} */ (`Uložený soubor loga této značky je poškozený nebo chybí. Vlastníci a správci mohou nahrát logo znovu v části Nastavení → Značky.`)
};

export const media_brand_made = /** @type {(inputs: Media_Brand_MadeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obrázek je v knihovně médií.`)
};

export const media_brand_make = /** @type {(inputs: Media_Brand_MakeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vytvořit obrázek značky`)
};

export const media_brand_none = /** @type {(inputs: Media_Brand_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatím nemá styl žádná značka. Nastavují ho vlastníci a správci v části Nastavení → Značky.`)
};

export const media_brand_none_link = /** @type {(inputs: Media_Brand_None_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přejít na značky`)
};

export const media_brand_optional = /** @type {(inputs: Media_Brand_OptionalInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.label} (nepovinné)`)
};

export const media_brand_photo = /** @type {(inputs: Media_Brand_PhotoInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Fotka`)
};

export const media_brand_photo_ai = /** @type {(inputs: Media_Brand_Photo_AiInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Fotka, kterou nahrávám, vznikla pomocí AI`)
};

export const media_brand_photo_current = /** @type {(inputs: Media_Brand_Photo_CurrentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Dříve použitá fotka`)
};

export const media_brand_photo_damaged = /** @type {(inputs: Media_Brand_Photo_DamagedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uložený soubor této fotky je poškozený nebo chybí. Nahrajte ji znovu nebo vyberte jinou.`)
};

export const media_brand_photo_empty = /** @type {(inputs: Media_Brand_Photo_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V knihovně zatím nejsou žádné obrázky.`)
};

export const media_brand_photo_gone = /** @type {(inputs: Media_Brand_Photo_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tuto fotku už nelze použít. Vyberte jinou.`)
};

export const media_brand_photo_none = /** @type {(inputs: Media_Brand_Photo_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bez fotky`)
};

export const media_brand_photo_of = /** @type {(inputs: Media_Brand_Photo_OfInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Fotka nahraná ${i?.date}`)
};

export const media_brand_photo_size = /** @type {(inputs: Media_Brand_Photo_SizeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Fotka má víc než 8 MB.`)
};

export const media_brand_photo_type = /** @type {(inputs: Media_Brand_Photo_TypeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyberte obrázek JPEG, PNG nebo WebP.`)
};

export const media_brand_photo_upload = /** @type {(inputs: Media_Brand_Photo_UploadInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nahrát fotku`)
};

export const media_brand_photo_uploading = /** @type {(inputs: Media_Brand_Photo_UploadingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nahrává se…`)
};

export const media_brand_pick = /** @type {(inputs: Media_Brand_PickInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyberte značku`)
};

export const media_brand_preview = /** @type {(inputs: Media_Brand_PreviewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Náhled`)
};

export const media_brand_preview_alt = /** @type {(inputs: Media_Brand_Preview_AltInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Náhled obrázku značky`)
};

export const media_brand_style_changed = /** @type {(inputs: Media_Brand_Style_ChangedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Styl značky se změnil. Zavřete toto okno a otevřete ho znovu.`)
};

export const media_brand_submit = /** @type {(inputs: Media_Brand_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přidat do knihovny`)
};

export const media_brand_submitting = /** @type {(inputs: Media_Brand_SubmittingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vytváří se obrázek…`)
};

export const media_brand_text_character = /** @type {(inputs: Media_Brand_Text_CharacterInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Písmo značky nemá znak „${i?.character}“.`)
};

export const media_brand_text_date = /** @type {(inputs: Media_Brand_Text_DateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Datum`)
};

export const media_brand_text_headline = /** @type {(inputs: Media_Brand_Text_HeadlineInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Titulek`)
};

export const media_brand_text_label = /** @type {(inputs: Media_Brand_Text_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Označení`)
};

export const media_brand_text_long = /** @type {(inputs: Media_Brand_Text_LongInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Text je na toto rozvržení moc dlouhý. Počet znaků, které se vejdou: ${i?.limit}.`)
};

export const media_brand_text_missing = /** @type {(inputs: Media_Brand_Text_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Něco sem napište.`)
};

export const media_brand_text_name = /** @type {(inputs: Media_Brand_Text_NameInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jméno`)
};

export const media_brand_text_number = /** @type {(inputs: Media_Brand_Text_NumberInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Číslo`)
};

export const media_brand_text_place = /** @type {(inputs: Media_Brand_Text_PlaceInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Místo`)
};

export const media_brand_text_point = /** @type {(inputs: Media_Brand_Text_PointInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Bod ${i?.number}`)
};

export const media_brand_text_price = /** @type {(inputs: Media_Brand_Text_PriceInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cena`)
};

export const media_brand_text_product = /** @type {(inputs: Media_Brand_Text_ProductInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Název produktu`)
};

export const media_brand_text_quote = /** @type {(inputs: Media_Brand_Text_QuoteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Citát`)
};

export const media_brand_text_role = /** @type {(inputs: Media_Brand_Text_RoleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Funkce`)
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
	return /** @type {LocalizedString} */ (`Název`)
};

export const media_create_post = /** @type {(inputs: Media_Create_PostInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vytvořit příspěvek s tímto obrázkem`)
};

export const media_create_post_unsaved = /** @type {(inputs: Media_Create_Post_UnsavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nejdřív uložte alternativní text, aby ho příspěvek dostal.`)
};

export const media_delete = /** @type {(inputs: Media_DeleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Smazat`)
};

export const media_delete_body = /** @type {(inputs: Media_Delete_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Smazat tento soubor? Z knihovny zmizí hned a jeho data se vymažou po 30 dnech.`)
};

export const media_delete_confirm = /** @type {(inputs: Media_Delete_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Smazat soubor`)
};

export const media_deleted = /** @type {(inputs: Media_DeletedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Soubor je smazaný.`)
};

export const media_dimensions = /** @type {(inputs: Media_DimensionsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Rozměry`)
};

export const media_dimensions_value = /** @type {(inputs: Media_Dimensions_ValueInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.width} × ${i?.height} px`)
};

export const media_duration = /** @type {(inputs: Media_DurationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Délka`)
};

export const media_empty_body = /** @type {(inputs: Media_Empty_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obrázky a videa, která přidáte do příspěvků, se objeví tady.`)
};

export const media_empty_filtered = /** @type {(inputs: Media_Empty_FilteredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tohoto druhu tu zatím nic není.`)
};

export const media_empty_title = /** @type {(inputs: Media_Empty_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatím tu nejsou žádná média`)
};

export const media_file_damaged = /** @type {(inputs: Media_File_DamagedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uložený soubor je poškozený nebo chybí. Pokud ho ještě máte, přidejte ho znovu do některého příspěvku. Vrátí se sem i do každého příspěvku, který ho používá.`)
};

export const media_filter_all = /** @type {(inputs: Media_Filter_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vše`)
};

export const media_filter_images = /** @type {(inputs: Media_Filter_ImagesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obrázky`)
};

export const media_filter_label = /** @type {(inputs: Media_Filter_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobrazit`)
};

export const media_filter_videos = /** @type {(inputs: Media_Filter_VideosInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Videa`)
};

export const media_in_use = /** @type {(inputs: Media_In_UseInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Použito v ${i?.count} příspěvku`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Použito v ${i?.count} příspěvcích`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Použito v ${i?.count} příspěvku`);
	return /** @type {LocalizedString} */ (`Použito v ${i?.count} příspěvcích`)
};

export const media_in_use_error = /** @type {(inputs: Media_In_Use_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Soubor ještě používá některý příspěvek, proto ho nejde smazat.`)
};

export const media_keep_hint = /** @type {(inputs: Media_Keep_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud se soubor tohoto videa nemá po zveřejnění nikdy smazat, zvolte „Ponechat“.`)
};

export const media_kind_image = /** @type {(inputs: Media_Kind_ImageInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obrázek`)
};

export const media_kind_video = /** @type {(inputs: Media_Kind_VideoInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video`)
};

export const media_link_gone = /** @type {(inputs: Media_Link_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Toto video už není v knihovně médií`)
};

export const media_load_more = /** @type {(inputs: Media_Load_MoreInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Načíst další`)
};

export const media_open_image = /** @type {(inputs: Media_Open_ImageInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Obrázek nahraný ${i?.date}`)
};

export const media_open_video = /** @type {(inputs: Media_Open_VideoInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Video nahrané ${i?.date}`)
};

export const media_size = /** @type {(inputs: Media_SizeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Velikost`)
};

export const media_state_processing = /** @type {(inputs: Media_State_ProcessingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zpracovává se`)
};

export const media_state_rejected = /** @type {(inputs: Media_State_RejectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odmítnuto`)
};

export const media_subtitle = /** @type {(inputs: Media_SubtitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obrázky a videa nahraná do tohoto pracovního prostoru.`)
};

export const media_title = /** @type {(inputs: Media_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Knihovna médií`)
};

export const media_type = /** @type {(inputs: Media_TypeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Typ`)
};

export const media_uploaded = /** @type {(inputs: Media_UploadedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nahráno`)
};

export const media_usage_none = /** @type {(inputs: Media_Usage_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento soubor nepoužívá žádný příspěvek.`)
};

export const media_usage_scheduled = /** @type {(inputs: Media_Usage_ScheduledInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Naplánováno na ${i?.when}`)
};

export const media_usage_title = /** @type {(inputs: Media_Usage_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Použito v`)
};

export const media_usage_untitled = /** @type {(inputs: Media_Usage_UntitledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek bez názvu`)
};
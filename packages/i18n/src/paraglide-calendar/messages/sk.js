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
import * as __paraglideRegistry from "../registry.js"


export const calendar_add_channel = /** @type {(inputs: Calendar_Add_ChannelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pridať kanál`)
};

export const calendar_approved_unscheduled = /** @type {(inputs: Calendar_Approved_UnscheduledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schválený, nenaplánovaný`)
};

export const calendar_channel_network = /** @type {(inputs: Calendar_Channel_NetworkInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel} na sieti ${i?.network}`)
};

export const calendar_channel_state = /** @type {(inputs: Calendar_Channel_StateInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.state}`)
};

export const calendar_chip_label = /** @type {(inputs: Calendar_Chip_LabelInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.time}, ${i?.channel}, ${i?.state}: ${i?.text}`)
};

export const calendar_chip_label_mixed = /** @type {(inputs: Calendar_Chip_Label_MixedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.time}, ${i?.channels}: ${i?.text}`)
};

export const calendar_chip_note = /** @type {(inputs: Calendar_Chip_NoteInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.label}. ${i?.note}`)
};

export const calendar_chip_tags = /** @type {(inputs: Calendar_Chip_TagsInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.label}. Štítky: ${i?.tags}`)
};

export const calendar_close = /** @type {(inputs: Calendar_CloseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Blízko iného príspevku`)
};

export const calendar_close_to = /** @type {(inputs: Calendar_Close_ToInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Menej než pol hodiny od iného príspevku v tom istom kanáli: ${i?.channels}`)
};

export const calendar_copy_body = /** @type {(inputs: Calendar_Copy_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Uverejnený príspevok sa nedá presunúť. Môžete vytvoriť jeho kópiu na ${i?.when} a pred naplánovaním ju upraviť.`)
};

export const calendar_copy_cancel = /** @type {(inputs: Calendar_Copy_CancelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušiť`)
};

export const calendar_copy_hint = /** @type {(inputs: Calendar_Copy_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento príspevok je už uverejnený. Klávesom Shift so šípkami si vyberiete deň pre jeho kópiu, najskôr dnešný.`)
};

export const calendar_copy_title = /** @type {(inputs: Calendar_Copy_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Duplikovať príspevok?`)
};

export const calendar_cover_not_set = /** @type {(inputs: Calendar_Cover_Not_SetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Titulný obrázok chýba`)
};

export const calendar_cover_unclear = /** @type {(inputs: Calendar_Cover_UnclearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skontrolujte titulný obrázok`)
};

export const calendar_create_post = /** @type {(inputs: Calendar_Create_PostInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vytvoriť príspevok`)
};

export const calendar_customized = /** @type {(inputs: Calendar_CustomizedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Prispôsobené`)
};

export const calendar_customized_for = /** @type {(inputs: Calendar_Customized_ForInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Prispôsobené pre: ${i?.channels}`)
};

export const calendar_day_empty = /** @type {(inputs: Calendar_Day_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nič naplánované`)
};

export const calendar_draft_updated = /** @type {(inputs: Calendar_Draft_UpdatedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Upravené ${i?.when}`)
};

export const calendar_drafts = /** @type {(inputs: Calendar_DraftsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Koncepty`)
};

export const calendar_drafts_empty = /** @type {(inputs: Calendar_Drafts_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Žiadne koncepty.`)
};

export const calendar_entry_open = /** @type {(inputs: Calendar_Entry_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Otvoriť`)
};

export const calendar_entry_options = /** @type {(inputs: Calendar_Entry_OptionsInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Možnosti príspevku: ${i?.text}`)
};

export const calendar_entry_preview = /** @type {(inputs: Calendar_Entry_PreviewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Náhľad`)
};

export const calendar_import_channels = /** @type {(inputs: Calendar_Import_ChannelsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Predvolené kanály`)
};

export const calendar_import_channels_hint = /** @type {(inputs: Calendar_Import_Channels_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pre riadky s prázdnym stĺpcom channels. V stĺpci uveďte používateľské mená kanálov oddelené čiarkou alebo medzerou.`)
};

export const calendar_import_checking = /** @type {(inputs: Calendar_Import_CheckingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Súbor sa kontroluje…`)
};

export const calendar_import_error_channel = /** @type {(inputs: Calendar_Import_Error_ChannelInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kanál ${i?.channel} nemôže uverejniť príspevok len s textom.`)
};

export const calendar_import_error_channel_media = /** @type {(inputs: Calendar_Import_Error_Channel_MediaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kanál ${i?.channel} nemôže uverejniť tieto médiá.`)
};

export const calendar_import_error_channels = /** @type {(inputs: Calendar_Import_Error_ChannelsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyplňte stĺpec channels alebo vyberte predvolené kanály.`)
};

export const calendar_import_error_column = /** @type {(inputs: Calendar_Import_Error_ColumnInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Neznámy stĺpec „${i?.name}“. Použite text, channels, date, time a media.`)
};

export const calendar_import_error_column_twice = /** @type {(inputs: Calendar_Import_Error_Column_TwiceInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Stĺpec „${i?.name}“ je v súbore dvakrát.`)
};

export const calendar_import_error_date = /** @type {(inputs: Calendar_Import_Error_DateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Dátum zadajte ako 2026-12-31 alebo 31.12.2026 a čas ako 9:30, 09:30 alebo 09:30:00.`)
};

export const calendar_import_error_date_half = /** @type {(inputs: Calendar_Import_Error_Date_HalfInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyplňte dátum aj čas, alebo nechajte obe polia prázdne.`)
};

export const calendar_import_error_empty = /** @type {(inputs: Calendar_Import_Error_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V súbore nie sú žiadne príspevky.`)
};

export const calendar_import_error_encoding = /** @type {(inputs: Calendar_Import_Error_EncodingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Súbor nie je uložený v kódovaní UTF-8. V Exceli zvoľte Uložiť ako a typ „CSV UTF-8“.`)
};

export const calendar_import_error_fields = /** @type {(inputs: Calendar_Import_Error_FieldsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Riadok má viac polí ako hlavička.`)
};

export const calendar_import_error_handle = /** @type {(inputs: Calendar_Import_Error_HandleInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Žiadny kanál nemá používateľské meno „${i?.handle}“.`)
};

export const calendar_import_error_handle_twice = /** @type {(inputs: Calendar_Import_Error_Handle_TwiceInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Používateľské meno „${i?.handle}“ má viac kanálov.`)
};

export const calendar_import_error_inactive = /** @type {(inputs: Calendar_Import_Error_InactiveInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kanál ${i?.channel}: ${i?.status}`)
};

export const calendar_import_error_media_failed = /** @type {(inputs: Calendar_Import_Error_Media_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Médium z odkazu na ${i?.host} sa nepodarilo stiahnuť.`)
};

export const calendar_import_error_media_file_too_many = /** @type {(inputs: Calendar_Import_Error_Media_File_Too_ManyInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Súbor má viac ako ${i?.count} odkaz na médium. Rozdeľte ho na menšie súbory.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Súbor má viac ako ${i?.count} odkazy na médiá. Rozdeľte ho na menšie súbory.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Súbor má viac ako ${i?.count} odkazu na médiá. Rozdeľte ho na menšie súbory.`);
	return /** @type {LocalizedString} */ (`Súbor má viac ako ${i?.count} odkazov na médiá. Rozdeľte ho na menšie súbory.`)
};

export const calendar_import_error_media_link = /** @type {(inputs: Calendar_Import_Error_Media_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkazy na médiá musia začínať na https, napríklad https://example.com/photo.jpg.`)
};

export const calendar_import_error_media_mix = /** @type {(inputs: Calendar_Import_Error_Media_MixInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok môže mať obrázky alebo jedno video, nie oboje.`)
};

export const calendar_import_error_media_rate_limited = /** @type {(inputs: Calendar_Import_Error_Media_Rate_LimitedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Práve sa importuje príliš veľa odkazov na médiá. Ak chcete pokračovať, vyberte súbor znova neskôr.`)
};

export const calendar_import_error_media_rejected = /** @type {(inputs: Calendar_Import_Error_Media_RejectedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Médium z ${i?.host} sa nedá použiť.`)
};

export const calendar_import_error_media_too_many = /** @type {(inputs: Calendar_Import_Error_Media_Too_ManyInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Riadok môže mať najviac ${i?.count} odkaz na médium.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Riadok môže mať najviac ${i?.count} odkazy na médiá.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Riadok môže mať najviac ${i?.count} odkazu na médiá.`);
	return /** @type {LocalizedString} */ (`Riadok môže mať najviac ${i?.count} odkazov na médiá.`)
};

export const calendar_import_error_quote = /** @type {(inputs: Calendar_Import_Error_QuoteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pole v úvodzovkách nie je uzavreté.`)
};

export const calendar_import_error_read = /** @type {(inputs: Calendar_Import_Error_ReadInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Súbor sa nepodarilo načítať.`)
};

export const calendar_import_error_text = /** @type {(inputs: Calendar_Import_Error_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text je prázdny.`)
};

export const calendar_import_error_text_column = /** @type {(inputs: Calendar_Import_Error_Text_ColumnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V súbore chýba stĺpec text.`)
};

export const calendar_import_error_too_large = /** @type {(inputs: Calendar_Import_Error_Too_LargeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Súbor je príliš veľký na jeden import. Rozdeľte ho na menšie súbory a importujte ich postupne.`)
};

export const calendar_import_error_too_many = /** @type {(inputs: Calendar_Import_Error_Too_ManyInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Súbor má viac ako ${i?.count} príspevok. Rozdeľte ho na menšie súbory.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Súbor má viac ako ${i?.count} príspevky. Rozdeľte ho na menšie súbory.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Súbor má viac ako ${i?.count} príspevku. Rozdeľte ho na menšie súbory.`);
	return /** @type {LocalizedString} */ (`Súbor má viac ako ${i?.count} príspevkov. Rozdeľte ho na menšie súbory.`)
};

export const calendar_import_example = /** @type {(inputs: Calendar_Import_ExampleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stiahnuť vzorový CSV`)
};

export const calendar_import_example_first = /** @type {(inputs: Calendar_Import_Example_FirstInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Dobrý deň! Tento príspevok vyjde v zadanom dátume a čase.`)
};

export const calendar_import_example_media = /** @type {(inputs: Calendar_Import_Example_MediaInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz na médium v ukážke je len zástupný a nestiahne sa. Nahraďte ho vlastným odkazom alebo stĺpec nechajte prázdny.`)
};

export const calendar_import_example_queue = /** @type {(inputs: Calendar_Import_Example_QueueInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento príspevok dostane najbližšie voľné miesto vo fronte.`)
};

export const calendar_import_fetch_stop = /** @type {(inputs: Calendar_Import_Fetch_StopInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zastaviť sťahovanie`)
};

export const calendar_import_fetch_stopped = /** @type {(inputs: Calendar_Import_Fetch_StoppedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sťahovanie sa zastavilo. Odkazy, ktoré už boli odoslané, sa aj tak dokončia v knižnici médií. Ak chcete pokračovať, vyberte súbor znova.`)
};

export const calendar_import_fetching = /** @type {(inputs: Calendar_Import_FetchingInputs) => LocalizedString} */ (i) => {
	const totalPlural = __paraglideRegistry.plural("sk", i?.total, {}, true);
	if (totalPlural === "one") return /** @type {LocalizedString} */ (`Sťahujú sa médiá: odkaz ${i?.current} z ${i?.total}…`);
	if (totalPlural === "few") return /** @type {LocalizedString} */ (`Sťahujú sa médiá: odkaz ${i?.current} z ${i?.total}…`);
	if (totalPlural === "many") return /** @type {LocalizedString} */ (`Sťahujú sa médiá: odkaz ${i?.current} z ${i?.total}…`);
	return /** @type {LocalizedString} */ (`Sťahujú sa médiá: odkaz ${i?.current} z ${i?.total}…`)
};

export const calendar_import_file = /** @type {(inputs: Calendar_Import_FileInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Súbor CSV`)
};

export const calendar_import_importing = /** @type {(inputs: Calendar_Import_ImportingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Importuje sa…`)
};

export const calendar_import_intro = /** @type {(inputs: Calendar_Import_IntroInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Z každého riadka vznikne jeden príspevok. Použite stĺpce text, channels, date, time a media; povinný je len text. Riadok bez dátumu a času sa zaradí do frontu každého kanála.`)
};

export const calendar_import_issue_channel = /** @type {(inputs: Calendar_Import_Issue_ChannelInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.problem}`)
};

export const calendar_import_issue_not_found = /** @type {(inputs: Calendar_Import_Issue_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanál sa nenašiel. Možno bol odstránený.`)
};

export const calendar_import_issue_out_of_scope = /** @type {(inputs: Calendar_Import_Issue_Out_Of_ScopeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K tomuto kanálu nemáte prístup.`)
};

export const calendar_import_issue_scope_missing = /** @type {(inputs: Calendar_Import_Issue_Scope_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Váš prístup tu nepovoľuje uverejňovať.`)
};

export const calendar_import_line = /** @type {(inputs: Calendar_Import_LineInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Riadok ${i?.line}: ${i?.problem}`)
};

export const calendar_import_media_hint = /** @type {(inputs: Calendar_Import_Media_HintInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Do stĺpca media napíšte najviac ${i?.count} odkaz https; viac odkazov oddeľte medzerou alebo znakom |. Pred kontrolou súboru sa stiahnu do knižnice médií.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Do stĺpca media napíšte najviac ${i?.count} odkazy https oddelené medzerou alebo znakom |. Pred kontrolou súboru sa stiahnu do knižnice médií.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Do stĺpca media napíšte najviac ${i?.count} odkazu https oddeleného medzerou alebo znakom |. Pred kontrolou súboru sa stiahnu do knižnice médií.`);
	return /** @type {LocalizedString} */ (`Do stĺpca media napíšte najviac ${i?.count} odkazov https oddelených medzerou alebo znakom |. Pred kontrolou súboru sa stiahnu do knižnice médií.`)
};

export const calendar_import_no_channels = /** @type {(inputs: Calendar_Import_No_ChannelsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Žiadny kanál nemôže uverejniť príspevok len s textom.`)
};

export const calendar_import_open = /** @type {(inputs: Calendar_Import_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Importovať CSV`)
};

export const calendar_import_problems = /** @type {(inputs: Calendar_Import_ProblemsInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`V súbore je ${i?.count} chyba. Opravte ho a vyberte znova.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`V súbore sú ${i?.count} chyby. Opravte ho a vyberte znova.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`V súbore je ${i?.count} chyby. Opravte ho a vyberte znova.`);
	return /** @type {LocalizedString} */ (`V súbore je ${i?.count} chýb. Opravte ho a vyberte znova.`)
};

export const calendar_import_ready = /** @type {(inputs: Calendar_Import_ReadyInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} príspevok je pripravený na import.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} príspevky sú pripravené na import.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} príspevku je pripraveného na import.`);
	return /** @type {LocalizedString} */ (`${i?.count} príspevkov je pripravených na import.`)
};

export const calendar_import_requested = /** @type {(inputs: Calendar_Import_RequestedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} príspevok čaká na schválenie.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} príspevky čakajú na schválenie.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} príspevku čaká na schválenie.`);
	return /** @type {LocalizedString} */ (`${i?.count} príspevkov čaká na schválenie.`)
};

export const calendar_import_requested_queue = /** @type {(inputs: Calendar_Import_Requested_QueueInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevky bez dátumu a času počas čakania nedostanú miesto vo fronte. Po schválení ich naplánujte.`)
};

export const calendar_import_scheduled = /** @type {(inputs: Calendar_Import_ScheduledInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} príspevok je naplánovaný.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} príspevky sú naplánované.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} príspevku je naplánovaného.`);
	return /** @type {LocalizedString} */ (`${i?.count} príspevkov je naplánovaných.`)
};

export const calendar_import_submit = /** @type {(inputs: Calendar_Import_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Importovať`)
};

export const calendar_import_title = /** @type {(inputs: Calendar_Import_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Import príspevkov zo súboru CSV`)
};

export const calendar_load_failed = /** @type {(inputs: Calendar_Load_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kalendár sa nepodarilo načítať. Skúste to znova.`)
};

export const calendar_more = /** @type {(inputs: Calendar_MoreInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`+${i?.count} ďalší`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`+${i?.count} ďalšie`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`+${i?.count} ďalšieho`);
	return /** @type {LocalizedString} */ (`+${i?.count} ďalších`)
};

export const calendar_more_channels = /** @type {(inputs: Calendar_More_ChannelsInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`+${i?.count}`)
};

export const calendar_move_approval = /** @type {(inputs: Calendar_Move_ApprovalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pred presunutím musí byť príspevok schválený.`)
};

export const calendar_move_changed = /** @type {(inputs: Calendar_Move_ChangedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok medzitým zmenil niekto iný. Kalendár teraz zobrazuje jeho aktuálnu verziu.`)
};

export const calendar_move_duplicate = /** @type {(inputs: Calendar_Move_DuplicateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok už možno je uverejnený. Čas zmeníte po jeho otvorení.`)
};

export const calendar_move_failed = /** @type {(inputs: Calendar_Move_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok sa nepodarilo presunúť. Skúste to znova.`)
};

export const calendar_move_hint = /** @type {(inputs: Calendar_Move_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok posuniete o deň alebo o týždeň klávesom Shift so šípkami. Všetky jeho kanály sa presunú spolu.`)
};

export const calendar_move_in_past = /** @type {(inputs: Calendar_Move_In_PastInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento čas už uplynul. Vyberte neskorší deň.`)
};

export const calendar_move_reapproval = /** @type {(inputs: Calendar_Move_ReapprovalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento čas je mimo schváleného rozsahu, príspevok preto treba znova schváliť.`)
};

export const calendar_move_unavailable = /** @type {(inputs: Calendar_Move_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok sa teraz nedá presunúť. Možno sa práve uverejňuje.`)
};

export const calendar_moved = /** @type {(inputs: Calendar_MovedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Presunuté na ${i?.when}`)
};

export const calendar_moved_standing = /** @type {(inputs: Calendar_Moved_StandingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`API kľúč môže tento príspevok znova naplánovať.`)
};

export const calendar_navigation = /** @type {(inputs: Calendar_NavigationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pohyb v kalendári`)
};

export const calendar_new_post_at = /** @type {(inputs: Calendar_New_Post_AtInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vytvoriť príspevok: ${i?.when}`)
};

export const calendar_next_day = /** @type {(inputs: Calendar_Next_DayInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nasledujúci deň`)
};

export const calendar_next_month = /** @type {(inputs: Calendar_Next_MonthInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nasledujúci mesiac`)
};

export const calendar_next_week = /** @type {(inputs: Calendar_Next_WeekInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nasledujúci týždeň`)
};

export const calendar_own_time = /** @type {(inputs: Calendar_Own_TimeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.when} v časovom pásme ${i?.tz}`)
};

export const calendar_previous_day = /** @type {(inputs: Calendar_Previous_DayInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Predchádzajúci deň`)
};

export const calendar_previous_month = /** @type {(inputs: Calendar_Previous_MonthInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Predchádzajúci mesiac`)
};

export const calendar_previous_week = /** @type {(inputs: Calendar_Previous_WeekInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Predchádzajúci týždeň`)
};

export const calendar_select_clear = /** @type {(inputs: Calendar_Select_ClearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušiť výber`)
};

export const calendar_select_max = /** @type {(inputs: Calendar_Select_MaxInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`V jednom odkaze môže byť najviac ${i?.max} príspevkov.`)
};

export const calendar_select_post = /** @type {(inputs: Calendar_Select_PostInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vybrať na posúdenie: ${i?.text}`)
};

export const calendar_selected = /** @type {(inputs: Calendar_SelectedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Vybraný ${i?.count} príspevok`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Vybrané ${i?.count} príspevky`);
	return /** @type {LocalizedString} */ (`Vybraných ${i?.count} príspevkov`)
};

export const calendar_share_action = /** @type {(inputs: Calendar_Share_ActionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poslať na posúdenie`)
};

export const calendar_share_cancel = /** @type {(inputs: Calendar_Share_CancelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušiť`)
};

export const calendar_share_comment = /** @type {(inputs: Calendar_Share_CommentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Môže komentovať`)
};

export const calendar_share_copied = /** @type {(inputs: Calendar_Share_CopiedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz je skopírovaný`)
};

export const calendar_share_copy = /** @type {(inputs: Calendar_Share_CopyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kopírovať odkaz`)
};

export const calendar_share_copy_failed = /** @type {(inputs: Calendar_Share_Copy_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kopírovanie zlyhalo. Označte odkaz a skopírujte ho sami.`)
};

export const calendar_share_decide = /** @type {(inputs: Calendar_Share_DecideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Môže schváliť alebo zamietnuť`)
};

export const calendar_share_decide_hint = /** @type {(inputs: Calendar_Share_Decide_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyžaduje vaše právo tieto príspevky schvaľovať. Potvrdí to kódom, ktorý mu pošleme e-mailom, a jeho schválenie sa počíta ako vaše. Pri príspevkoch, ktoré ste na schválenie poslali vy alebo vaše API kľúče, sa počíta, len ak autor žiadosti môže schváliť vlastný príspevok.`)
};

export const calendar_share_decide_off = /** @type {(inputs: Calendar_Share_Decide_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pravidlá schvaľovania nedovoľujú rozhodovať cez odkaz na posúdenie, takže nebude môcť schvaľovať ani zamietať. Vlastník alebo správca to zapne v Nastaveniach, časť Schvaľovanie. Príspevky, ktoré už čakajú na schválenie, potom potrebujú novú žiadosť.`)
};

export const calendar_share_decide_some = /** @type {(inputs: Calendar_Share_Decide_SomeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Niektoré pravidlá schvaľovania v tomto pracovnom priestore nedovoľujú rozhodovať cez odkaz na posúdenie. Príspevky, na ktoré sa vzťahujú, nebude môcť schváliť ani zamietnuť.`)
};

export const calendar_share_done = /** @type {(inputs: Calendar_Share_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hotovo`)
};

export const calendar_share_email = /** @type {(inputs: Calendar_Share_EmailInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jeho e-mail`)
};

export const calendar_share_email_hint = /** @type {(inputs: Calendar_Share_Email_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Niekto, kto nie je členom tohto pracovného priestoru. Odkaz mu pošleme e-mailom.`)
};

export const calendar_share_email_invalid = /** @type {(inputs: Calendar_Share_Email_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Toto nie je e-mailová adresa.`)
};

export const calendar_share_email_missing = /** @type {(inputs: Calendar_Share_Email_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zadajte jeho e-mail.`)
};

export const calendar_share_expiry = /** @type {(inputs: Calendar_Share_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz platí do`)
};

export const calendar_share_expiry_hint = /** @type {(inputs: Calendar_Share_Expiry_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Najviac 90 dní odo dneška.`)
};

export const calendar_share_expiry_range = /** @type {(inputs: Calendar_Share_Expiry_RangeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyberte deň od dneška najviac 90 dní dopredu.`)
};

export const calendar_share_forbidden = /** @type {(inputs: Calendar_Share_ForbiddenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jeden z týchto príspevkov nemôžete zdieľať.`)
};

export const calendar_share_forbidden_decide = /** @type {(inputs: Calendar_Share_Forbidden_DecideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jeden z týchto príspevkov nemôžete schváliť, takže ani on.`)
};

export const calendar_share_intro = /** @type {(inputs: Calendar_Share_IntroInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Jeden človek mimo pracovného priestoru uvidí tento príspevok v aktuálnej podobe a môže ho komentovať.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Jeden človek mimo pracovného priestoru uvidí tieto ${i?.count} príspevky v aktuálnej podobe a môže ich komentovať.`);
	return /** @type {LocalizedString} */ (`Jeden človek mimo pracovného priestoru uvidí týchto ${i?.count} príspevkov v aktuálnej podobe a môže ich komentovať.`)
};

export const calendar_share_intro_view = /** @type {(inputs: Calendar_Share_Intro_ViewInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Jeden človek mimo pracovného priestoru uvidí tento príspevok v aktuálnej podobe.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Jeden človek mimo pracovného priestoru uvidí tieto ${i?.count} príspevky v aktuálnej podobe.`);
	return /** @type {LocalizedString} */ (`Jeden človek mimo pracovného priestoru uvidí týchto ${i?.count} príspevkov v aktuálnej podobe.`)
};

export const calendar_share_invited = /** @type {(inputs: Calendar_Share_InvitedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Odkaz sme poslali na ${i?.email}.`)
};

export const calendar_share_is_member = /** @type {(inputs: Calendar_Share_Is_MemberInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento človek je členom pracovného priestoru. Členovia posudzujú priamo v aplikácii.`)
};

export const calendar_share_language = /** @type {(inputs: Calendar_Share_LanguageInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jazyk jeho stránky`)
};

export const calendar_share_mail_unavailable = /** @type {(inputs: Calendar_Share_Mail_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento server nevie posielať e-maily, takže by nedostal kód. Vypnite schvaľovanie alebo najprv nastavte e-mail.`)
};

export const calendar_share_name = /** @type {(inputs: Calendar_Share_NameInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Meno (nepovinné)`)
};

export const calendar_share_no_destinations = /** @type {(inputs: Calendar_Share_No_DestinationsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Niektorý príspevok ešte nemá kanál. Najprv ho pridajte ku každému príspevku.`)
};

export const calendar_share_not_found = /** @type {(inputs: Calendar_Share_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Niektorý príspevok medzitým niekto zmazal. Obnovte stránku a skúste to znova.`)
};

export const calendar_share_not_invited = /** @type {(inputs: Calendar_Share_Not_InvitedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`E-mail na ${i?.email} sa neodoslal. Pošlite mu tento odkaz sami.`)
};

export const calendar_share_once = /** @type {(inputs: Calendar_Share_OnceInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz sa zobrazí iba teraz. Zrušiť ho môžete v Nastaveniach, časť Odkazy na posúdenie.`)
};

export const calendar_share_password = /** @type {(inputs: Calendar_Share_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Na vytvorenie odkazu, cez ktorý sa dá schvaľovať, treba zadať heslo.`)
};

export const calendar_share_ready_title = /** @type {(inputs: Calendar_Share_Ready_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz na posúdenie je pripravený`)
};

export const calendar_share_submit = /** @type {(inputs: Calendar_Share_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vytvoriť odkaz`)
};

export const calendar_sidebar_collapse = /** @type {(inputs: Calendar_Sidebar_CollapseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skryť zoznam kanálov`)
};

export const calendar_sidebar_expand = /** @type {(inputs: Calendar_Sidebar_ExpandInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobraziť zoznam kanálov`)
};

export const calendar_tag_current = /** @type {(inputs: Calendar_Tag_CurrentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vybraný štítok`)
};

export const calendar_tag_filter = /** @type {(inputs: Calendar_Tag_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Filtrovať podľa štítka`)
};

export const calendar_tag_gone = /** @type {(inputs: Calendar_Tag_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odstránený štítok`)
};

export const calendar_tags_all = /** @type {(inputs: Calendar_Tags_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Všetky štítky`)
};

export const calendar_time_zone = /** @type {(inputs: Calendar_Time_ZoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Časové pásmo: ${i?.tz}`)
};

export const calendar_today = /** @type {(inputs: Calendar_TodayInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Dnes`)
};

export const calendar_truncated = /** @type {(inputs: Calendar_TruncatedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V tomto období je viac príspevkov, než dokáže kalendár zobraziť, preto niektoré chýbajú. Ak ich chcete vidieť všetky, vyberte kratšie obdobie.`)
};

export const calendar_undo = /** @type {(inputs: Calendar_UndoInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vrátiť späť`)
};

export const calendar_view_list = /** @type {(inputs: Calendar_View_ListInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zoznam`)
};

export const calendar_view_month = /** @type {(inputs: Calendar_View_MonthInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Mesiac`)
};

export const calendar_view_week = /** @type {(inputs: Calendar_View_WeekInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Týždeň`)
};

export const calendar_views = /** @type {(inputs: Calendar_ViewsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobrazenie kalendára`)
};

export const calendar_waiting = /** @type {(inputs: Calendar_WaitingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čaká`)
};

export const calendar_waiting_approval = /** @type {(inputs: Calendar_Waiting_ApprovalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čaká na schválenie`)
};

export const home_empty_body = /** @type {(inputs: Home_Empty_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tu sa zobrazia príspevky, ktoré naplánujete.`)
};

export const home_empty_title = /** @type {(inputs: Home_Empty_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatiaľ nemáte nič naplánované`)
};

export const nav_new_post = /** @type {(inputs: Nav_New_PostInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nový príspevok`)
};

export const onboarding_agent_approved = /** @type {(inputs: Onboarding_Agent_ApprovedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schváľte príspevok agenta`)
};

export const onboarding_agent_draft = /** @type {(inputs: Onboarding_Agent_DraftInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nechajte agenta napísať koncept`)
};

export const onboarding_agent_published = /** @type {(inputs: Onboarding_Agent_PublishedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pozrite si zverejnený príspevok`)
};

export const onboarding_api_key = /** @type {(inputs: Onboarding_Api_KeyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vytvorte API kľúč`)
};

export const onboarding_channel = /** @type {(inputs: Onboarding_ChannelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pripojte kanál`)
};

export const onboarding_count = /** @type {(inputs: Onboarding_CountInputs) => LocalizedString} */ (i) => {
	const donePlural = __paraglideRegistry.plural("sk", i?.done, {}, true);
	if (donePlural === "one") return /** @type {LocalizedString} */ (`Hotovo: ${i?.done} z 5`);
	if (donePlural === "few") return /** @type {LocalizedString} */ (`Hotovo: ${i?.done} z 5`);
	if (donePlural === "many") return /** @type {LocalizedString} */ (`Hotovo: ${i?.done} z 5`);
	return /** @type {LocalizedString} */ (`Hotovo: ${i?.done} z 5`)
};

export const onboarding_done = /** @type {(inputs: Onboarding_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hotovo`)
};

export const onboarding_hide = /** @type {(inputs: Onboarding_HideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skryť`)
};

export const onboarding_steps = /** @type {(inputs: Onboarding_StepsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Všetky kroky`)
};

export const onboarding_title = /** @type {(inputs: Onboarding_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nech váš agent začne publikovať`)
};

export const posts_scheduled = /** @type {(inputs: Posts_ScheduledInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} naplánovaný príspevok`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} naplánované príspevky`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} naplánovaného príspevku`);
	return /** @type {LocalizedString} */ (`${i?.count} naplánovaných príspevkov`)
};
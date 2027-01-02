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
	return /** @type {LocalizedString} */ (`Přidat kanál`)
};

export const calendar_approved_unscheduled = /** @type {(inputs: Calendar_Approved_UnscheduledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schválený, nenaplánovaný`)
};

export const calendar_channel_network = /** @type {(inputs: Calendar_Channel_NetworkInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel} na síti ${i?.network}`)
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
	return /** @type {LocalizedString} */ (`Blízko jiného příspěvku`)
};

export const calendar_close_to = /** @type {(inputs: Calendar_Close_ToInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Méně než půl hodiny od jiného příspěvku na stejném kanálu: ${i?.channels}`)
};

export const calendar_copy_body = /** @type {(inputs: Calendar_Copy_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Zveřejněný příspěvek nejde přesunout. Můžete vytvořit jeho kopii na ${i?.when} a před naplánováním ji upravit.`)
};

export const calendar_copy_cancel = /** @type {(inputs: Calendar_Copy_CancelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušit`)
};

export const calendar_copy_hint = /** @type {(inputs: Calendar_Copy_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento příspěvek už je zveřejněný. Klávesou Shift se šipkami vyberete den pro jeho kopii, nejdříve dnešek.`)
};

export const calendar_copy_title = /** @type {(inputs: Calendar_Copy_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Duplikovat příspěvek?`)
};

export const calendar_cover_not_set = /** @type {(inputs: Calendar_Cover_Not_SetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Úvodní obrázek chybí`)
};

export const calendar_cover_unclear = /** @type {(inputs: Calendar_Cover_UnclearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zkontrolujte úvodní obrázek`)
};

export const calendar_create_post = /** @type {(inputs: Calendar_Create_PostInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vytvořit příspěvek`)
};

export const calendar_customized = /** @type {(inputs: Calendar_CustomizedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přizpůsobeno`)
};

export const calendar_customized_for = /** @type {(inputs: Calendar_Customized_ForInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Přizpůsobeno pro: ${i?.channels}`)
};

export const calendar_day_empty = /** @type {(inputs: Calendar_Day_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nic naplánováno`)
};

export const calendar_draft_updated = /** @type {(inputs: Calendar_Draft_UpdatedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Upraveno ${i?.when}`)
};

export const calendar_drafts = /** @type {(inputs: Calendar_DraftsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Koncepty`)
};

export const calendar_drafts_empty = /** @type {(inputs: Calendar_Drafts_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Žádné koncepty.`)
};

export const calendar_entry_open = /** @type {(inputs: Calendar_Entry_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Otevřít`)
};

export const calendar_entry_options = /** @type {(inputs: Calendar_Entry_OptionsInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Možnosti příspěvku: ${i?.text}`)
};

export const calendar_entry_preview = /** @type {(inputs: Calendar_Entry_PreviewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Náhled`)
};

export const calendar_import_channels = /** @type {(inputs: Calendar_Import_ChannelsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Výchozí kanály`)
};

export const calendar_import_channels_hint = /** @type {(inputs: Calendar_Import_Channels_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pro řádky s prázdným sloupcem channels. Ve sloupci uveďte uživatelská jména kanálů oddělená čárkou nebo mezerou.`)
};

export const calendar_import_checking = /** @type {(inputs: Calendar_Import_CheckingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Soubor se kontroluje…`)
};

export const calendar_import_error_channel = /** @type {(inputs: Calendar_Import_Error_ChannelInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kanál ${i?.channel} nemůže zveřejnit příspěvek jen s textem.`)
};

export const calendar_import_error_channel_media = /** @type {(inputs: Calendar_Import_Error_Channel_MediaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kanál ${i?.channel} nemůže zveřejnit tato média.`)
};

export const calendar_import_error_channels = /** @type {(inputs: Calendar_Import_Error_ChannelsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyplňte sloupec channels, nebo vyberte výchozí kanály.`)
};

export const calendar_import_error_column = /** @type {(inputs: Calendar_Import_Error_ColumnInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Neznámý sloupec „${i?.name}“. Použijte text, channels, date, time a media.`)
};

export const calendar_import_error_column_twice = /** @type {(inputs: Calendar_Import_Error_Column_TwiceInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Sloupec „${i?.name}“ je v souboru dvakrát.`)
};

export const calendar_import_error_date = /** @type {(inputs: Calendar_Import_Error_DateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Datum zadejte jako 2026-12-31 nebo 31.12.2026 a čas jako 9:30, 09:30 nebo 09:30:00.`)
};

export const calendar_import_error_date_half = /** @type {(inputs: Calendar_Import_Error_Date_HalfInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyplňte datum i čas, nebo nechte obě pole prázdná.`)
};

export const calendar_import_error_empty = /** @type {(inputs: Calendar_Import_Error_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V souboru nejsou žádné příspěvky.`)
};

export const calendar_import_error_encoding = /** @type {(inputs: Calendar_Import_Error_EncodingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Soubor není uložený v kódování UTF-8. V Excelu zvolte Uložit jako a typ „CSV UTF-8“.`)
};

export const calendar_import_error_fields = /** @type {(inputs: Calendar_Import_Error_FieldsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Řádek má víc polí než záhlaví.`)
};

export const calendar_import_error_handle = /** @type {(inputs: Calendar_Import_Error_HandleInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Žádný kanál nemá uživatelské jméno „${i?.handle}“.`)
};

export const calendar_import_error_handle_twice = /** @type {(inputs: Calendar_Import_Error_Handle_TwiceInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Uživatelské jméno „${i?.handle}“ má víc kanálů.`)
};

export const calendar_import_error_inactive = /** @type {(inputs: Calendar_Import_Error_InactiveInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kanál ${i?.channel}: ${i?.status}`)
};

export const calendar_import_error_media_failed = /** @type {(inputs: Calendar_Import_Error_Media_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Médium z odkazu na ${i?.host} se nepodařilo stáhnout.`)
};

export const calendar_import_error_media_file_too_many = /** @type {(inputs: Calendar_Import_Error_Media_File_Too_ManyInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Soubor má víc než ${i?.count} odkaz na médium. Rozdělte ho na menší soubory.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Soubor má víc než ${i?.count} odkazy na média. Rozdělte ho na menší soubory.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Soubor má víc než ${i?.count} odkazu na média. Rozdělte ho na menší soubory.`);
	return /** @type {LocalizedString} */ (`Soubor má víc než ${i?.count} odkazů na média. Rozdělte ho na menší soubory.`)
};

export const calendar_import_error_media_link = /** @type {(inputs: Calendar_Import_Error_Media_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkazy na média musí začínat na https, například https://example.com/photo.jpg.`)
};

export const calendar_import_error_media_mix = /** @type {(inputs: Calendar_Import_Error_Media_MixInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek může mít obrázky, nebo jedno video, ne obojí.`)
};

export const calendar_import_error_media_rate_limited = /** @type {(inputs: Calendar_Import_Error_Media_Rate_LimitedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Právě se importuje příliš mnoho odkazů na média. Pokud chcete pokračovat, vyberte soubor znovu později.`)
};

export const calendar_import_error_media_rejected = /** @type {(inputs: Calendar_Import_Error_Media_RejectedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Médium z ${i?.host} nejde použít.`)
};

export const calendar_import_error_media_too_many = /** @type {(inputs: Calendar_Import_Error_Media_Too_ManyInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Řádek může mít nejvýš ${i?.count} odkaz na médium.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Řádek může mít nejvýš ${i?.count} odkazy na média.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Řádek může mít nejvýš ${i?.count} odkazu na média.`);
	return /** @type {LocalizedString} */ (`Řádek může mít nejvýš ${i?.count} odkazů na média.`)
};

export const calendar_import_error_quote = /** @type {(inputs: Calendar_Import_Error_QuoteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pole v uvozovkách není uzavřené.`)
};

export const calendar_import_error_read = /** @type {(inputs: Calendar_Import_Error_ReadInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Soubor se nepodařilo načíst.`)
};

export const calendar_import_error_text = /** @type {(inputs: Calendar_Import_Error_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text je prázdný.`)
};

export const calendar_import_error_text_column = /** @type {(inputs: Calendar_Import_Error_Text_ColumnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V souboru chybí sloupec text.`)
};

export const calendar_import_error_too_large = /** @type {(inputs: Calendar_Import_Error_Too_LargeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Soubor je na jeden import příliš velký. Rozdělte ho na menší soubory a importujte je postupně.`)
};

export const calendar_import_error_too_many = /** @type {(inputs: Calendar_Import_Error_Too_ManyInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Soubor má víc než ${i?.count} příspěvek. Rozdělte ho na menší soubory.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Soubor má víc než ${i?.count} příspěvky. Rozdělte ho na menší soubory.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Soubor má víc než ${i?.count} příspěvku. Rozdělte ho na menší soubory.`);
	return /** @type {LocalizedString} */ (`Soubor má víc než ${i?.count} příspěvků. Rozdělte ho na menší soubory.`)
};

export const calendar_import_example = /** @type {(inputs: Calendar_Import_ExampleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stáhnout ukázkový CSV`)
};

export const calendar_import_example_first = /** @type {(inputs: Calendar_Import_Example_FirstInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Dobrý den! Tento příspěvek vyjde v zadaném datu a čase.`)
};

export const calendar_import_example_media = /** @type {(inputs: Calendar_Import_Example_MediaInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz na médium v ukázce je jen zástupný a nestáhne se. Nahraďte ho vlastním odkazem, nebo sloupec nechte prázdný.`)
};

export const calendar_import_example_queue = /** @type {(inputs: Calendar_Import_Example_QueueInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento příspěvek dostane nejbližší volné místo ve frontě.`)
};

export const calendar_import_fetch_stop = /** @type {(inputs: Calendar_Import_Fetch_StopInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zastavit stahování`)
};

export const calendar_import_fetch_stopped = /** @type {(inputs: Calendar_Import_Fetch_StoppedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stahování se zastavilo. Odkazy, které už byly odeslány, se i tak dokončí v knihovně médií. Pokud chcete pokračovat, vyberte soubor znovu.`)
};

export const calendar_import_fetching = /** @type {(inputs: Calendar_Import_FetchingInputs) => LocalizedString} */ (i) => {
	const totalPlural = __paraglideRegistry.plural("cs", i?.total, {}, true);
	if (totalPlural === "one") return /** @type {LocalizedString} */ (`Stahují se média: odkaz ${i?.current} z ${i?.total}…`);
	if (totalPlural === "few") return /** @type {LocalizedString} */ (`Stahují se média: odkaz ${i?.current} z ${i?.total}…`);
	if (totalPlural === "many") return /** @type {LocalizedString} */ (`Stahují se média: odkaz ${i?.current} z ${i?.total}…`);
	return /** @type {LocalizedString} */ (`Stahují se média: odkaz ${i?.current} z ${i?.total}…`)
};

export const calendar_import_file = /** @type {(inputs: Calendar_Import_FileInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Soubor CSV`)
};

export const calendar_import_importing = /** @type {(inputs: Calendar_Import_ImportingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Importuje se…`)
};

export const calendar_import_intro = /** @type {(inputs: Calendar_Import_IntroInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Z každého řádku vznikne jeden příspěvek. Použijte sloupce text, channels, date, time a media; povinný je jen text. Řádek bez data a času se zařadí do fronty každého kanálu.`)
};

export const calendar_import_issue_channel = /** @type {(inputs: Calendar_Import_Issue_ChannelInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.problem}`)
};

export const calendar_import_issue_not_found = /** @type {(inputs: Calendar_Import_Issue_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanál se nenašel. Možná byl odstraněn.`)
};

export const calendar_import_issue_out_of_scope = /** @type {(inputs: Calendar_Import_Issue_Out_Of_ScopeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K tomuto kanálu nemáte přístup.`)
};

export const calendar_import_issue_scope_missing = /** @type {(inputs: Calendar_Import_Issue_Scope_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Váš přístup tady nepovoluje zveřejňovat.`)
};

export const calendar_import_line = /** @type {(inputs: Calendar_Import_LineInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Řádek ${i?.line}: ${i?.problem}`)
};

export const calendar_import_media_hint = /** @type {(inputs: Calendar_Import_Media_HintInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Do sloupce media napište nejvýš ${i?.count} odkaz https; víc odkazů oddělte mezerou nebo znakem |. Před kontrolou souboru se stáhnou do knihovny médií.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Do sloupce media napište nejvýš ${i?.count} odkazy https oddělené mezerou nebo znakem |. Před kontrolou souboru se stáhnou do knihovny médií.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Do sloupce media napište nejvýš ${i?.count} odkazu https odděleného mezerou nebo znakem |. Před kontrolou souboru se stáhnou do knihovny médií.`);
	return /** @type {LocalizedString} */ (`Do sloupce media napište nejvýš ${i?.count} odkazů https oddělených mezerou nebo znakem |. Před kontrolou souboru se stáhnou do knihovny médií.`)
};

export const calendar_import_no_channels = /** @type {(inputs: Calendar_Import_No_ChannelsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Žádný kanál nemůže zveřejnit příspěvek jen s textem.`)
};

export const calendar_import_open = /** @type {(inputs: Calendar_Import_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Importovat CSV`)
};

export const calendar_import_problems = /** @type {(inputs: Calendar_Import_ProblemsInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`V souboru je ${i?.count} chyba. Opravte ho a vyberte znovu.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`V souboru jsou ${i?.count} chyby. Opravte ho a vyberte znovu.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`V souboru je ${i?.count} chyby. Opravte ho a vyberte znovu.`);
	return /** @type {LocalizedString} */ (`V souboru je ${i?.count} chyb. Opravte ho a vyberte znovu.`)
};

export const calendar_import_ready = /** @type {(inputs: Calendar_Import_ReadyInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} příspěvek je připravený k importu.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} příspěvky jsou připravené k importu.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} příspěvku je připraveno k importu.`);
	return /** @type {LocalizedString} */ (`${i?.count} příspěvků je připraveno k importu.`)
};

export const calendar_import_requested = /** @type {(inputs: Calendar_Import_RequestedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} příspěvek čeká na schválení.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} příspěvky čekají na schválení.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} příspěvku čeká na schválení.`);
	return /** @type {LocalizedString} */ (`${i?.count} příspěvků čeká na schválení.`)
};

export const calendar_import_requested_queue = /** @type {(inputs: Calendar_Import_Requested_QueueInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvky bez data a času během čekání nedostanou místo ve frontě. Po schválení je naplánujte.`)
};

export const calendar_import_scheduled = /** @type {(inputs: Calendar_Import_ScheduledInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} příspěvek je naplánovaný.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} příspěvky jsou naplánované.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} příspěvku je naplánováno.`);
	return /** @type {LocalizedString} */ (`${i?.count} příspěvků je naplánováno.`)
};

export const calendar_import_submit = /** @type {(inputs: Calendar_Import_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Importovat`)
};

export const calendar_import_title = /** @type {(inputs: Calendar_Import_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Import příspěvků ze souboru CSV`)
};

export const calendar_load_failed = /** @type {(inputs: Calendar_Load_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kalendář se nepodařilo načíst. Zkuste to znovu.`)
};

export const calendar_more = /** @type {(inputs: Calendar_MoreInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`+${i?.count} další`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`+${i?.count} další`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`+${i?.count} dalšího`);
	return /** @type {LocalizedString} */ (`+${i?.count} dalších`)
};

export const calendar_more_channels = /** @type {(inputs: Calendar_More_ChannelsInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`+${i?.count}`)
};

export const calendar_move_approval = /** @type {(inputs: Calendar_Move_ApprovalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Než příspěvek přesunete, musí být schválený.`)
};

export const calendar_move_changed = /** @type {(inputs: Calendar_Move_ChangedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek mezitím upravil někdo jiný. Kalendář teď ukazuje jeho aktuální verzi.`)
};

export const calendar_move_duplicate = /** @type {(inputs: Calendar_Move_DuplicateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek už možná je zveřejněný. Čas změníte po jeho otevření.`)
};

export const calendar_move_failed = /** @type {(inputs: Calendar_Move_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek se nepodařilo přesunout. Zkuste to znovu.`)
};

export const calendar_move_hint = /** @type {(inputs: Calendar_Move_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Klávesou Shift se šipkami posunete příspěvek o den nebo o týden. Všechny jeho kanály se přesunou společně.`)
};

export const calendar_move_in_past = /** @type {(inputs: Calendar_Move_In_PastInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento čas už uplynul. Vyberte pozdější den.`)
};

export const calendar_move_reapproval = /** @type {(inputs: Calendar_Move_ReapprovalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento čas je mimo schválený rozsah, příspěvek proto musí být znovu schválen.`)
};

export const calendar_move_unavailable = /** @type {(inputs: Calendar_Move_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek teď nejde přesunout. Možná se právě zveřejňuje.`)
};

export const calendar_moved = /** @type {(inputs: Calendar_MovedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Přesunuto na ${i?.when}`)
};

export const calendar_moved_standing = /** @type {(inputs: Calendar_Moved_StandingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`API klíč může tento příspěvek znovu naplánovat.`)
};

export const calendar_navigation = /** @type {(inputs: Calendar_NavigationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pohyb v kalendáři`)
};

export const calendar_new_post_at = /** @type {(inputs: Calendar_New_Post_AtInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vytvořit příspěvek: ${i?.when}`)
};

export const calendar_next_day = /** @type {(inputs: Calendar_Next_DayInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Následující den`)
};

export const calendar_next_month = /** @type {(inputs: Calendar_Next_MonthInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Další měsíc`)
};

export const calendar_next_week = /** @type {(inputs: Calendar_Next_WeekInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Další týden`)
};

export const calendar_own_time = /** @type {(inputs: Calendar_Own_TimeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.when} v časovém pásmu ${i?.tz}`)
};

export const calendar_previous_day = /** @type {(inputs: Calendar_Previous_DayInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Předchozí den`)
};

export const calendar_previous_month = /** @type {(inputs: Calendar_Previous_MonthInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Předchozí měsíc`)
};

export const calendar_previous_week = /** @type {(inputs: Calendar_Previous_WeekInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Předchozí týden`)
};

export const calendar_select_clear = /** @type {(inputs: Calendar_Select_ClearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušit výběr`)
};

export const calendar_select_max = /** @type {(inputs: Calendar_Select_MaxInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`V jednom odkazu může být nejvýše ${i?.max} příspěvků.`)
};

export const calendar_select_post = /** @type {(inputs: Calendar_Select_PostInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vybrat k posouzení: ${i?.text}`)
};

export const calendar_selected = /** @type {(inputs: Calendar_SelectedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Vybrán ${i?.count} příspěvek`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Vybrány ${i?.count} příspěvky`);
	return /** @type {LocalizedString} */ (`Vybráno ${i?.count} příspěvků`)
};

export const calendar_share_action = /** @type {(inputs: Calendar_Share_ActionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poslat k posouzení`)
};

export const calendar_share_cancel = /** @type {(inputs: Calendar_Share_CancelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušit`)
};

export const calendar_share_comment = /** @type {(inputs: Calendar_Share_CommentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Může komentovat`)
};

export const calendar_share_copied = /** @type {(inputs: Calendar_Share_CopiedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz je zkopírovaný`)
};

export const calendar_share_copy = /** @type {(inputs: Calendar_Share_CopyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kopírovat odkaz`)
};

export const calendar_share_copy_failed = /** @type {(inputs: Calendar_Share_Copy_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kopírování selhalo. Označte odkaz a zkopírujte ho sami.`)
};

export const calendar_share_decide = /** @type {(inputs: Calendar_Share_DecideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Může schválit nebo zamítnout`)
};

export const calendar_share_decide_hint = /** @type {(inputs: Calendar_Share_Decide_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyžaduje vaše právo tyto příspěvky schvalovat. Potvrdí to kódem, který mu pošleme e-mailem, a jeho schválení se počítá jako vaše. U příspěvků, které jste ke schválení poslali vy nebo vaše API klíče, se počítá, jen pokud autor žádosti může schválit vlastní příspěvek.`)
};

export const calendar_share_decide_off = /** @type {(inputs: Calendar_Share_Decide_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pravidla schvalování nedovolují rozhodovat přes odkaz k posouzení, takže nebude moct schvalovat ani zamítat. Vlastník nebo správce to zapne v Nastavení, část Schvalování. Příspěvky, které už čekají na schválení, pak potřebují novou žádost.`)
};

export const calendar_share_decide_some = /** @type {(inputs: Calendar_Share_Decide_SomeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Některá pravidla schvalování v tomto pracovním prostoru nedovolují rozhodovat přes odkaz k posouzení. Příspěvky, na které se vztahují, nebude moct schválit ani zamítnout.`)
};

export const calendar_share_done = /** @type {(inputs: Calendar_Share_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hotovo`)
};

export const calendar_share_email = /** @type {(inputs: Calendar_Share_EmailInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jeho e-mail`)
};

export const calendar_share_email_hint = /** @type {(inputs: Calendar_Share_Email_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Někdo, kdo není členem tohoto pracovního prostoru. Odkaz mu pošleme e-mailem.`)
};

export const calendar_share_email_invalid = /** @type {(inputs: Calendar_Share_Email_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tohle není e-mailová adresa.`)
};

export const calendar_share_email_missing = /** @type {(inputs: Calendar_Share_Email_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zadejte jeho e-mail.`)
};

export const calendar_share_expiry = /** @type {(inputs: Calendar_Share_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz platí do`)
};

export const calendar_share_expiry_hint = /** @type {(inputs: Calendar_Share_Expiry_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nejvýše 90 dní ode dneška.`)
};

export const calendar_share_expiry_range = /** @type {(inputs: Calendar_Share_Expiry_RangeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyberte den ode dneška nejvýše 90 dní dopředu.`)
};

export const calendar_share_forbidden = /** @type {(inputs: Calendar_Share_ForbiddenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jeden z těchto příspěvků nemůžete sdílet.`)
};

export const calendar_share_forbidden_decide = /** @type {(inputs: Calendar_Share_Forbidden_DecideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jeden z těchto příspěvků nemůžete schválit, takže ani on.`)
};

export const calendar_share_intro = /** @type {(inputs: Calendar_Share_IntroInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Jeden člověk mimo pracovní prostor uvidí tento příspěvek v aktuální podobě a může ho komentovat.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Jeden člověk mimo pracovní prostor uvidí tyto ${i?.count} příspěvky v aktuální podobě a může je komentovat.`);
	return /** @type {LocalizedString} */ (`Jeden člověk mimo pracovní prostor uvidí těchto ${i?.count} příspěvků v aktuální podobě a může je komentovat.`)
};

export const calendar_share_intro_view = /** @type {(inputs: Calendar_Share_Intro_ViewInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Jeden člověk mimo pracovní prostor uvidí tento příspěvek v aktuální podobě.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Jeden člověk mimo pracovní prostor uvidí tyto ${i?.count} příspěvky v aktuální podobě.`);
	return /** @type {LocalizedString} */ (`Jeden člověk mimo pracovní prostor uvidí těchto ${i?.count} příspěvků v aktuální podobě.`)
};

export const calendar_share_invited = /** @type {(inputs: Calendar_Share_InvitedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Odkaz jsme poslali na ${i?.email}.`)
};

export const calendar_share_is_member = /** @type {(inputs: Calendar_Share_Is_MemberInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento člověk je členem pracovního prostoru. Členové posuzují přímo v aplikaci.`)
};

export const calendar_share_language = /** @type {(inputs: Calendar_Share_LanguageInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jazyk jeho stránky`)
};

export const calendar_share_mail_unavailable = /** @type {(inputs: Calendar_Share_Mail_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento server neumí posílat e-maily, takže by nedostal kód. Vypněte schvalování, nebo nejdřív nastavte e-mail.`)
};

export const calendar_share_name = /** @type {(inputs: Calendar_Share_NameInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jméno (nepovinné)`)
};

export const calendar_share_no_destinations = /** @type {(inputs: Calendar_Share_No_DestinationsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Některý příspěvek ještě nemá kanál. Nejdřív ho přidejte ke každému příspěvku.`)
};

export const calendar_share_not_found = /** @type {(inputs: Calendar_Share_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Některý příspěvek mezitím někdo smazal. Obnovte stránku a zkuste to znovu.`)
};

export const calendar_share_not_invited = /** @type {(inputs: Calendar_Share_Not_InvitedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`E-mail na ${i?.email} se neodeslal. Pošlete mu tento odkaz sami.`)
};

export const calendar_share_once = /** @type {(inputs: Calendar_Share_OnceInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz se zobrazí jen teď. Zrušit ho můžete v Nastavení, část Odkazy k posouzení.`)
};

export const calendar_share_password = /** @type {(inputs: Calendar_Share_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K vytvoření odkazu, přes který se dá schvalovat, je potřeba zadat heslo.`)
};

export const calendar_share_ready_title = /** @type {(inputs: Calendar_Share_Ready_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz k posouzení je připravený`)
};

export const calendar_share_submit = /** @type {(inputs: Calendar_Share_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vytvořit odkaz`)
};

export const calendar_sidebar_collapse = /** @type {(inputs: Calendar_Sidebar_CollapseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skrýt seznam kanálů`)
};

export const calendar_sidebar_expand = /** @type {(inputs: Calendar_Sidebar_ExpandInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobrazit seznam kanálů`)
};

export const calendar_tag_current = /** @type {(inputs: Calendar_Tag_CurrentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vybraný štítek`)
};

export const calendar_tag_filter = /** @type {(inputs: Calendar_Tag_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Filtrovat podle štítku`)
};

export const calendar_tag_gone = /** @type {(inputs: Calendar_Tag_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Smazaný štítek`)
};

export const calendar_tags_all = /** @type {(inputs: Calendar_Tags_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Všechny štítky`)
};

export const calendar_time_zone = /** @type {(inputs: Calendar_Time_ZoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Časové pásmo: ${i?.tz}`)
};

export const calendar_today = /** @type {(inputs: Calendar_TodayInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Dnes`)
};

export const calendar_truncated = /** @type {(inputs: Calendar_TruncatedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V tomto období je víc příspěvků, než kalendář dokáže zobrazit, takže některé chybí. Pokud je chcete vidět všechny, vyberte kratší období.`)
};

export const calendar_undo = /** @type {(inputs: Calendar_UndoInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vrátit zpět`)
};

export const calendar_view_list = /** @type {(inputs: Calendar_View_ListInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Seznam`)
};

export const calendar_view_month = /** @type {(inputs: Calendar_View_MonthInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Měsíc`)
};

export const calendar_view_week = /** @type {(inputs: Calendar_View_WeekInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Týden`)
};

export const calendar_views = /** @type {(inputs: Calendar_ViewsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobrazení kalendáře`)
};

export const calendar_waiting = /** @type {(inputs: Calendar_WaitingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čeká`)
};

export const calendar_waiting_approval = /** @type {(inputs: Calendar_Waiting_ApprovalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čeká na schválení`)
};

export const home_empty_body = /** @type {(inputs: Home_Empty_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tady se zobrazí příspěvky, které naplánujete.`)
};

export const home_empty_title = /** @type {(inputs: Home_Empty_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatím nemáte nic naplánováno`)
};

export const nav_new_post = /** @type {(inputs: Nav_New_PostInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nový příspěvek`)
};

export const onboarding_agent_approved = /** @type {(inputs: Onboarding_Agent_ApprovedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schvalte příspěvek agenta`)
};

export const onboarding_agent_draft = /** @type {(inputs: Onboarding_Agent_DraftInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nechte agenta napsat koncept`)
};

export const onboarding_agent_published = /** @type {(inputs: Onboarding_Agent_PublishedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Podívejte se na zveřejněný příspěvek`)
};

export const onboarding_api_key = /** @type {(inputs: Onboarding_Api_KeyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vytvořte API klíč`)
};

export const onboarding_channel = /** @type {(inputs: Onboarding_ChannelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Připojte kanál`)
};

export const onboarding_count = /** @type {(inputs: Onboarding_CountInputs) => LocalizedString} */ (i) => {
	const donePlural = __paraglideRegistry.plural("cs", i?.done, {}, true);
	if (donePlural === "one") return /** @type {LocalizedString} */ (`Hotovo: ${i?.done} z 5`);
	if (donePlural === "few") return /** @type {LocalizedString} */ (`Hotovo: ${i?.done} z 5`);
	if (donePlural === "many") return /** @type {LocalizedString} */ (`Hotovo: ${i?.done} z 5`);
	return /** @type {LocalizedString} */ (`Hotovo: ${i?.done} z 5`)
};

export const onboarding_done = /** @type {(inputs: Onboarding_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hotovo`)
};

export const onboarding_hide = /** @type {(inputs: Onboarding_HideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skrýt`)
};

export const onboarding_steps = /** @type {(inputs: Onboarding_StepsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Všechny kroky`)
};

export const onboarding_title = /** @type {(inputs: Onboarding_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ať váš agent začne publikovat`)
};

export const posts_scheduled = /** @type {(inputs: Posts_ScheduledInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} naplánovaný příspěvek`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} naplánované příspěvky`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} naplánovaného příspěvku`);
	return /** @type {LocalizedString} */ (`${i?.count} naplánovaných příspěvků`)
};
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


export const audience_all = /** @type {(inputs: Audience_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Všechny komentáře`)
};

export const audience_all_channels = /** @type {(inputs: Audience_All_ChannelsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Všechny kanály`)
};

export const audience_answer = /** @type {(inputs: Audience_AnswerInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše odpověď`)
};

export const audience_changed = /** @type {(inputs: Audience_ChangedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Autor ho upravil`)
};

export const audience_channel_gone = /** @type {(inputs: Audience_Channel_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Neznámý kanál`)
};

export const audience_channel_itself = /** @type {(inputs: Audience_Channel_ItselfInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Váš kanál`)
};

export const audience_check = /** @type {(inputs: Audience_CheckInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zkontrolovat teď`)
};

export const audience_check_done = /** @type {(inputs: Audience_Check_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut čte komentáře. Nové se tu zobrazí samy.`)
};

export const audience_check_nothing = /** @type {(inputs: Audience_Check_NothingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Za posledních 30 dní není zveřejněný žádný příspěvek, který by šlo zkontrolovat.`)
};

export const audience_check_recent = /** @type {(inputs: Audience_Check_RecentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tyto komentáře se kontrolovaly před chvílí. Zkuste to znovu za pár minut.`)
};

export const audience_check_reconnect = /** @type {(inputs: Audience_Check_ReconnectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nejdřív znovu připojte kanál. Do té doby Kronaut nemůže číst jeho komentáře.`)
};

export const audience_check_slow = /** @type {(inputs: Audience_Check_SlowInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Trvá to déle než obvykle. Nové komentáře se tu zobrazí samy.`)
};

export const audience_checked = /** @type {(inputs: Audience_CheckedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Naposledy zkontrolováno ${i?.when}`)
};

export const audience_checking = /** @type {(inputs: Audience_CheckingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kontroluje se…`)
};

export const audience_empty_body = /** @type {(inputs: Audience_Empty_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobrazí se tu, co lidé napíšou pod vaše zveřejněné příspěvky.`)
};

export const audience_empty_filter = /** @type {(inputs: Audience_Empty_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Těmto filtrům neodpovídá žádný komentář.`)
};

export const audience_empty_title = /** @type {(inputs: Audience_Empty_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nejsou tu žádné komentáře`)
};

export const audience_ended = /** @type {(inputs: Audience_EndedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kronaut čte komentáře 30 dní po zveřejnění příspěvku. Pozdější najdete na síti ${i?.network}.`)
};

export const audience_filter_channel = /** @type {(inputs: Audience_Filter_ChannelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanál`)
};

export const audience_filter_state = /** @type {(inputs: Audience_Filter_StateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stav`)
};

export const audience_gone = /** @type {(inputs: Audience_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento komentář tu už není.`)
};

export const audience_hidden_post = /** @type {(inputs: Audience_Hidden_PostInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek, který jde i na kanály, které nevidíte`)
};

export const audience_load_failed = /** @type {(inputs: Audience_Load_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentáře se nepodařilo načíst. Zkuste to znovu.`)
};

export const audience_mark_done = /** @type {(inputs: Audience_Mark_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Označit jako vyřízený`)
};

export const audience_mark_undone = /** @type {(inputs: Audience_Mark_UndoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ještě není vyřízený`)
};

export const audience_more = /** @type {(inputs: Audience_MoreInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobrazit další`)
};

export const audience_more_on_network = /** @type {(inputs: Audience_More_On_NetworkInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kronaut nezobrazuje všechny komentáře pod tímto příspěvkem. Zbytek je na síti ${i?.network}.`)
};

export const audience_never_checked = /** @type {(inputs: Audience_Never_CheckedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatím nezkontrolováno`)
};

export const audience_no_channels_body = /** @type {(inputs: Audience_No_Channels_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Připojte kanál na Instagramu a zobrazí se tu komentáře pod jeho příspěvky.`)
};

export const audience_no_channels_title = /** @type {(inputs: Audience_No_Channels_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentáře z Instagramu na jednom místě`)
};

export const audience_none = /** @type {(inputs: Audience_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nejsou tu žádné komentáře.`)
};

export const audience_on_network = /** @type {(inputs: Audience_On_NetworkInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Komentáře na síti ${i?.network}`)
};

export const audience_open = /** @type {(inputs: Audience_OpenInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Otevřít na síti ${i?.network}`)
};

export const audience_post_gone = /** @type {(inputs: Audience_Post_GoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Tento příspěvek už na síti ${i?.network} není.`)
};

export const audience_reconnect = /** @type {(inputs: Audience_ReconnectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Znovu připojte kanál ${i?.channel}, aby Kronaut mohl číst jeho komentáře.`)
};

export const audience_remove = /** @type {(inputs: Audience_RemoveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odstranit z Kronautu`)
};

export const audience_remove_ask = /** @type {(inputs: Audience_Remove_AskInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odstranit`)
};

export const audience_remove_body = /** @type {(inputs: Audience_Remove_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Jeho text a autor z Kronautu natrvalo zmizí. Na síti ${i?.network} komentář zůstane.`)
};

export const audience_remove_keep = /** @type {(inputs: Audience_Remove_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ponechat`)
};

export const audience_remove_title = /** @type {(inputs: Audience_Remove_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odstranit tento komentář z Kronautu?`)
};

export const audience_removed = /** @type {(inputs: Audience_RemovedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentář je z Kronautu odstraněný.`)
};

export const audience_someone = /** @type {(inputs: Audience_SomeoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Někdo`)
};

export const audience_state_answered = /** @type {(inputs: Audience_State_AnsweredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zodpovězený`)
};

export const audience_state_done = /** @type {(inputs: Audience_State_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyřízený`)
};

export const audience_state_new = /** @type {(inputs: Audience_State_NewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nový`)
};

export const audience_text_changed = /** @type {(inputs: Audience_Text_ChangedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Autor tento komentář upravil. Nejdřív si přečtěte nový text.`)
};

export const audience_to_channels = /** @type {(inputs: Audience_To_ChannelsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přejít na kanály`)
};

export const audience_under = /** @type {(inputs: Audience_UnderInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Napsáno pod komentář, jehož autorem je`)
};

export const audience_untitled = /** @type {(inputs: Audience_UntitledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek bez textu`)
};
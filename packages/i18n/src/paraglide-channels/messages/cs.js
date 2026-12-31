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
import * as __paraglideRegistry from "../registry.js"


export const channels_add = /** @type {(inputs: Channels_AddInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přidat kanál`)
};

export const channels_all_networks = /** @type {(inputs: Channels_All_NetworksInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Všechny sítě`)
};

export const channels_best_times_weekdays = /** @type {(inputs: Channels_Best_Times_WeekdaysInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`V pracovní dny v ${i?.time}`)
};

export const channels_best_times_weekend = /** @type {(inputs: Channels_Best_Times_WeekendInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`O víkendu v ${i?.time}`)
};

export const channels_brand_of = /** @type {(inputs: Channels_Brand_OfInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Značka kanálu ${i?.name}`)
};

export const channels_brand_saved = /** @type {(inputs: Channels_Brand_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanál teď patří k jiné značce`)
};

export const channels_chat_bot_not_admin = /** @type {(inputs: Channels_Chat_Bot_Not_AdminInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Váš bot není správcem tohoto kanálu s právem zveřejňovat zprávy. Změňte to v nastavení kanálu a zkuste to znovu.`)
};

export const channels_chat_hint = /** @type {(inputs: Channels_Chat_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nejdřív z bota svého pracovního prostoru udělejte správce kanálu s právem zveřejňovat zprávy.`)
};

export const channels_chat_label = /** @type {(inputs: Channels_Chat_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uživatelské jméno nebo ID kanálu`)
};

export const channels_chat_no_bot = /** @type {(inputs: Channels_Chat_No_BotInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Váš pracovní prostor nemá funkčního bota pro Telegram. Vlastník nebo správce ho může přidat v Nastavení, v části Vlastní aplikace.`)
};

export const channels_chat_not_a_channel = /** @type {(inputs: Channels_Chat_Not_A_ChannelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tohle je skupina nebo osoba. Přidat jdou jen kanály.`)
};

export const channels_chat_not_found = /** @type {(inputs: Channels_Chat_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Telegram tento kanál nenašel. Zkontrolujte uživatelské jméno, nebo nejdřív přidejte do kanálu svého bota.`)
};

export const channels_chat_own_apps = /** @type {(inputs: Channels_Chat_Own_AppsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastavit bota`)
};

export const channels_chat_placeholder = /** @type {(inputs: Channels_Chat_PlaceholderInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`@vaskanal`)
};

export const channels_connect_bad_url = /** @type {(inputs: Channels_Connect_Bad_UrlInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Síť vrátila nebezpečnou přihlašovací adresu, proto se připojování zastavilo.`)
};

export const channels_connect_body = /** @type {(inputs: Channels_Connect_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přihlásíte se v síti a pak se vrátíte sem.`)
};

export const channels_connect_button = /** @type {(inputs: Channels_Connect_ButtonInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Připojit ${i?.name}`)
};

export const channels_connect_check_handle = /** @type {(inputs: Channels_Connect_Check_HandleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Síť požadavek nepřijala. Zkontrolujte uživatelské jméno a zkuste to znovu.`)
};

export const channels_connect_none = /** @type {(inputs: Channels_Connect_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Na tomto serveru zatím není nastavená žádná síť.`)
};

export const channels_connect_not_set_up = /** @type {(inputs: Channels_Connect_Not_Set_UpInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tato síť není na tomto serveru nastavená.`)
};

export const channels_connect_title = /** @type {(inputs: Channels_Connect_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Připojit kanál`)
};

export const channels_connect_unavailable = /** @type {(inputs: Channels_Connect_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Síť je momentálně nedostupná. Zkuste to později.`)
};

export const channels_connected = /** @type {(inputs: Channels_ConnectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanál je připojený.`)
};

export const channels_connected_list = /** @type {(inputs: Channels_Connected_ListInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Připojené kanály: ${i?.names}.`)
};

export const channels_connected_named = /** @type {(inputs: Channels_Connected_NamedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kanál ${i?.name} je připojený.`)
};

export const channels_disconnect = /** @type {(inputs: Channels_DisconnectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odpojit`)
};

export const channels_disconnect_body = /** @type {(inputs: Channels_Disconnect_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Odpojit ${i?.name}? Příspěvky naplánované do tohoto kanálu se nezveřejní. Později ho můžete znovu připojit.`)
};

export const channels_disconnect_confirm = /** @type {(inputs: Channels_Disconnect_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odpojit kanál`)
};

export const channels_disconnect_data = /** @type {(inputs: Channels_Disconnect_DataInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Kronaut smaže název a statistiky tohoto kanálu do ${i?.count} dne od jeho odpojení.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Kronaut smaže název a statistiky tohoto kanálu do ${i?.count} dnů od jeho odpojení.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Kronaut smaže název a statistiky tohoto kanálu do ${i?.count} dne od jeho odpojení.`);
	return /** @type {LocalizedString} */ (`Kronaut smaže název a statistiky tohoto kanálu do ${i?.count} dnů od jeho odpojení.`)
};

export const channels_disconnected = /** @type {(inputs: Channels_DisconnectedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kanál ${i?.name} byl odpojen.`)
};

export const channels_empty_body = /** @type {(inputs: Channels_Empty_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přidejte kanál a můžete začít publikovat.`)
};

export const channels_error_app_config = /** @type {(inputs: Channels_Error_App_ConfigInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Aplikace této sítě není správně nastavená. Zkontrolujte ji v Nastavení v části Sítě nebo Vlastní aplikace, nebo se obraťte na toho, kdo spravuje tento server.`)
};

export const channels_error_forbidden = /** @type {(inputs: Channels_Error_ForbiddenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V tomto pracovním prostoru nemůžete připojovat kanály.`)
};

export const channels_error_generic = /** @type {(inputs: Channels_Error_GenericInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanál se nepodařilo připojit. Zkuste to znovu.`)
};

export const channels_error_no_accounts = /** @type {(inputs: Channels_Error_No_AccountsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Žádný účet nebyl zpřístupněn. Připojte kanál znovu a vyberte alespoň jednu stránku, na které můžete zveřejňovat příspěvky.`)
};

export const channels_error_provider_denied = /** @type {(inputs: Channels_Error_Provider_DeniedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Připojení bylo v síti zrušeno.`)
};

export const channels_error_provider_error = /** @type {(inputs: Channels_Error_Provider_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Síť připojení nedokončila. Zkuste to znovu.`)
};

export const channels_error_server_error = /** @type {(inputs: Channels_Error_Server_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanál se nepodařilo uložit. Zkuste to znovu.`)
};

export const channels_error_session_mismatch = /** @type {(inputs: Channels_Error_Session_MismatchInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Připojení se dokončilo pod jiným přihlášením. Začněte znovu.`)
};

export const channels_error_state_invalid = /** @type {(inputs: Channels_Error_State_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz pro připojení vypršel nebo už byl použit. Začněte znovu.`)
};

export const channels_error_too_many_accounts = /** @type {(inputs: Channels_Error_Too_Many_AccountsInputs) => LocalizedString} */ (i) => {
	const maxPlural = __paraglideRegistry.plural("cs", i?.max, {}, true);
	if (maxPlural === "one") return /** @type {LocalizedString} */ (`Zpřístupnili jste příliš mnoho účtů. Připojte kanál znovu a vyberte nejvýš ${i?.max} účet.`);
	if (maxPlural === "few") return /** @type {LocalizedString} */ (`Zpřístupnili jste příliš mnoho účtů. Připojte kanál znovu a vyberte nejvýš ${i?.max} účty.`);
	if (maxPlural === "many") return /** @type {LocalizedString} */ (`Zpřístupnili jste příliš mnoho účtů. Připojte kanál znovu a vyberte nejvýš ${i?.max} účtu.`);
	return /** @type {LocalizedString} */ (`Zpřístupnili jste příliš mnoho účtů. Připojte kanál znovu a vyberte nejvýš ${i?.max} účtů.`)
};

export const channels_followers = /** @type {(inputs: Channels_FollowersInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Sledující: ${i?.value}`)
};

export const channels_followers_change = /** @type {(inputs: Channels_Followers_ChangeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.change} za 30 dní`)
};

export const channels_google_access = /** @type {(inputs: Channels_Google_AccessInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Spravovat přístup v účtu Google`)
};

export const channels_google_privacy = /** @type {(inputs: Channels_Google_PrivacyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zásady ochrany soukromí Google`)
};

export const channels_groups_edit = /** @type {(inputs: Channels_Groups_EditInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skupiny`)
};

export const channels_groups_edit_of = /** @type {(inputs: Channels_Groups_Edit_OfInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Upravit skupiny kanálu ${i?.name}`)
};

export const channels_groups_of = /** @type {(inputs: Channels_Groups_OfInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Skupiny kanálu ${i?.name}`)
};

export const channels_handle_label = /** @type {(inputs: Channels_Handle_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše uživatelské jméno (nepovinné)`)
};

export const channels_handle_placeholder = /** @type {(inputs: Channels_Handle_PlaceholderInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`vasejmeno.bsky.social`)
};

export const channels_insights_reconnect = /** @type {(inputs: Channels_Insights_ReconnectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Znovu připojte kanál a získejte podrobné statistiky`)
};

export const channels_not_set_up = /** @type {(inputs: Channels_Not_Set_UpInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatím nenastavené`)
};

export const channels_open_profile = /** @type {(inputs: Channels_Open_ProfileInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Otevřít profil`)
};

export const channels_pick_body = /** @type {(inputs: Channels_Pick_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyberte kanály, do kterých má Kronaut zveřejňovat. Další můžete připojit později.`)
};

export const channels_pick_confirm = /** @type {(inputs: Channels_Pick_ConfirmInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Připojit ${i?.count} kanál`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Připojit ${i?.count} kanály`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Připojit ${i?.count} kanálu`);
	return /** @type {LocalizedString} */ (`Připojit ${i?.count} kanálů`)
};

export const channels_pick_connected = /** @type {(inputs: Channels_Pick_ConnectedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} kanál je připojený.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} kanály jsou připojené.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} kanálu je připojeno.`);
	return /** @type {LocalizedString} */ (`${i?.count} kanálů je připojeno.`)
};

export const channels_pick_expired = /** @type {(inputs: Channels_Pick_ExpiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Platnost výběru vypršela. Spusťte připojení znovu a vyberte kanály.`)
};

export const channels_pick_title = /** @type {(inputs: Channels_Pick_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyberte kanály k připojení`)
};

export const channels_queue = /** @type {(inputs: Channels_QueueInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Fronta`)
};

export const channels_ready = /** @type {(inputs: Channels_ReadyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Připravené k připojení`)
};

export const channels_reconnect = /** @type {(inputs: Channels_ReconnectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Znovu připojit`)
};

export const channels_server_invalid = /** @type {(inputs: Channels_Server_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zadejte název serveru, například mastodon.social.`)
};

export const channels_server_label = /** @type {(inputs: Channels_Server_LabelInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Váš server ${i?.name}`)
};

export const channels_server_placeholder = /** @type {(inputs: Channels_Server_PlaceholderInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`mastodon.social`)
};

export const channels_server_rate_limited = /** @type {(inputs: Channels_Server_Rate_LimitedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V poslední době se nastavilo příliš mnoho serverů. Zkuste to znovu za hodinu.`)
};

export const channels_server_rejected = /** @type {(inputs: Channels_Server_RejectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento server Kronaut nepřijal. Zkontrolujte název nebo zkuste jiný server.`)
};

export const channels_server_unreachable = /** @type {(inputs: Channels_Server_UnreachableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K tomuto serveru se nepodařilo připojit. Zkuste to později.`)
};

export const channels_setup_ask = /** @type {(inputs: Channels_Setup_AskInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`O nastavení sítě, kterou potřebujete, požádejte provozovatele tohoto serveru.`)
};

export const channels_setup_ask_rest = /** @type {(inputs: Channels_Setup_Ask_RestInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sítě s odkazem si můžete nastavit sami. O ostatní požádejte provozovatele tohoto serveru.`)
};

export const channels_setup_check_own_app = /** @type {(inputs: Channels_Setup_Check_Own_AppInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Opravit vlastní aplikaci`)
};

export const channels_setup_docs = /** @type {(inputs: Channels_Setup_DocsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Většina sítí nejdřív potřebuje aplikaci na tomto serveru. Pokud server provozujete, postupujte podle návodu. Pokud ne, obraťte se na jeho provozovatele.`)
};

export const channels_setup_here = /** @type {(inputs: Channels_Setup_HereInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Většina sítí nejdřív potřebuje aplikaci na tomto serveru. Vyberte síť a zobrazí se postup.`)
};

export const channels_setup_open_guide = /** @type {(inputs: Channels_Setup_Open_GuideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Návod k nastavení`)
};

export const channels_setup_own_app = /** @type {(inputs: Channels_Setup_Own_AppInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přidat vlastní aplikaci`)
};

export const channels_shorten_links = /** @type {(inputs: Channels_Shorten_LinksInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zkracovat odkazy`)
};

export const channels_shorten_links_off = /** @type {(inputs: Channels_Shorten_Links_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkazy v tomto kanálu se nebudou zkracovat`)
};

export const channels_shorten_links_on = /** @type {(inputs: Channels_Shorten_Links_OnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkazy v tomto kanálu se budou zkracovat`)
};

export const channels_signature = /** @type {(inputs: Channels_SignatureInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Podpis`)
};

export const channels_signature_named = /** @type {(inputs: Channels_Signature_NamedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Podpis: ${i?.name}`)
};

export const channels_signature_none = /** @type {(inputs: Channels_Signature_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Žádný`)
};

export const channels_signature_saved = /** @type {(inputs: Channels_Signature_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Podpis je uložený`)
};

export const channels_subtitle = /** @type {(inputs: Channels_SubtitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sociální účty, na které tento pracovní prostor publikuje.`)
};

export const channels_title = /** @type {(inputs: Channels_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanály`)
};

export const channels_youtube_terms = /** @type {(inputs: Channels_Youtube_TermsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Smluvní podmínky YouTube`)
};

export const queue_add = /** @type {(inputs: Queue_AddInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přidat čas`)
};

export const queue_evergreen = /** @type {(inputs: Queue_EvergreenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Volné termíny se 24 h předem doplní nadčasovými příspěvky.`)
};

export const queue_saved = /** @type {(inputs: Queue_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Fronta byla uložena.`)
};

export const standing_row_title = /** @type {(inputs: Standing_Row_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Trvalé schválení pro API klíč`)
};
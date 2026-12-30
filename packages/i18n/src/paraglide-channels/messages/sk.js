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
	return /** @type {LocalizedString} */ (`Pridať kanál`)
};

export const channels_all_networks = /** @type {(inputs: Channels_All_NetworksInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Všetky siete`)
};

export const channels_best_times_weekdays = /** @type {(inputs: Channels_Best_Times_WeekdaysInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`V pracovné dni o ${i?.time}`)
};

export const channels_best_times_weekend = /** @type {(inputs: Channels_Best_Times_WeekendInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Cez víkend o ${i?.time}`)
};

export const channels_brand_of = /** @type {(inputs: Channels_Brand_OfInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Značka kanála ${i?.name}`)
};

export const channels_brand_saved = /** @type {(inputs: Channels_Brand_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanál patrí k inej značke`)
};

export const channels_chat_bot_not_admin = /** @type {(inputs: Channels_Chat_Bot_Not_AdminInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Váš bot nie je správcom tohto kanála s právom uverejňovať správy. Zmeňte to v nastaveniach kanála a skúste to znova.`)
};

export const channels_chat_hint = /** @type {(inputs: Channels_Chat_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Najprv z bota vášho pracovného priestoru urobte správcu kanála s právom uverejňovať správy.`)
};

export const channels_chat_label = /** @type {(inputs: Channels_Chat_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Používateľské meno alebo ID kanála`)
};

export const channels_chat_no_bot = /** @type {(inputs: Channels_Chat_No_BotInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Váš pracovný priestor nemá funkčného bota pre Telegram. Vlastník alebo správca ho môže pridať v Nastaveniach, v časti Vlastné aplikácie.`)
};

export const channels_chat_not_a_channel = /** @type {(inputs: Channels_Chat_Not_A_ChannelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Toto je skupina alebo osoba. Pridať sa dajú len kanály.`)
};

export const channels_chat_not_found = /** @type {(inputs: Channels_Chat_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Telegram tento kanál nenašiel. Skontrolujte používateľské meno alebo najprv pridajte do kanála svojho bota.`)
};

export const channels_chat_own_apps = /** @type {(inputs: Channels_Chat_Own_AppsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastaviť bota`)
};

export const channels_chat_placeholder = /** @type {(inputs: Channels_Chat_PlaceholderInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`@vaskanal`)
};

export const channels_connect_bad_url = /** @type {(inputs: Channels_Connect_Bad_UrlInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sieť vrátila nebezpečnú prihlasovaciu adresu, preto sa pripájanie zastavilo.`)
};

export const channels_connect_body = /** @type {(inputs: Channels_Connect_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Prihlásite sa v sieti a potom sa vrátite sem.`)
};

export const channels_connect_button = /** @type {(inputs: Channels_Connect_ButtonInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Pripojiť ${i?.name}`)
};

export const channels_connect_check_handle = /** @type {(inputs: Channels_Connect_Check_HandleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sieť požiadavku neprijala. Skontrolujte používateľské meno a skúste to znova.`)
};

export const channels_connect_none = /** @type {(inputs: Channels_Connect_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Na tomto serveri zatiaľ nie je nastavená žiadna sieť.`)
};

export const channels_connect_not_set_up = /** @type {(inputs: Channels_Connect_Not_Set_UpInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Táto sieť nie je na tomto serveri nastavená.`)
};

export const channels_connect_title = /** @type {(inputs: Channels_Connect_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pripojiť kanál`)
};

export const channels_connect_unavailable = /** @type {(inputs: Channels_Connect_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sieť je momentálne nedostupná. Skúste to neskôr.`)
};

export const channels_connected = /** @type {(inputs: Channels_ConnectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanál je pripojený.`)
};

export const channels_connected_list = /** @type {(inputs: Channels_Connected_ListInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Pripojené kanály: ${i?.names}.`)
};

export const channels_connected_named = /** @type {(inputs: Channels_Connected_NamedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kanál ${i?.name} je pripojený.`)
};

export const channels_disconnect = /** @type {(inputs: Channels_DisconnectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odpojiť`)
};

export const channels_disconnect_body = /** @type {(inputs: Channels_Disconnect_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Odpojiť ${i?.name}? Príspevky naplánované do tohto kanála sa nezverejnia. Neskôr ho môžete znova pripojiť.`)
};

export const channels_disconnect_confirm = /** @type {(inputs: Channels_Disconnect_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odpojiť kanál`)
};

export const channels_disconnect_data = /** @type {(inputs: Channels_Disconnect_DataInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Kronaut vymaže názov a štatistiky tohto kanála do ${i?.count} dňa od jeho odpojenia.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Kronaut vymaže názov a štatistiky tohto kanála do ${i?.count} dní od jeho odpojenia.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Kronaut vymaže názov a štatistiky tohto kanála do ${i?.count} dňa od jeho odpojenia.`);
	return /** @type {LocalizedString} */ (`Kronaut vymaže názov a štatistiky tohto kanála do ${i?.count} dní od jeho odpojenia.`)
};

export const channels_disconnected = /** @type {(inputs: Channels_DisconnectedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kanál ${i?.name} bol odpojený.`)
};

export const channels_empty_body = /** @type {(inputs: Channels_Empty_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pridajte kanál a môžete začať publikovať.`)
};

export const channels_error_app_config = /** @type {(inputs: Channels_Error_App_ConfigInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Aplikácia tejto siete nie je správne nastavená. Skontrolujte ju v Nastaveniach v časti Siete alebo Vlastné aplikácie, alebo sa obráťte na toho, kto spravuje tento server.`)
};

export const channels_error_forbidden = /** @type {(inputs: Channels_Error_ForbiddenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V tomto pracovnom priestore nemôžete pripájať kanály.`)
};

export const channels_error_generic = /** @type {(inputs: Channels_Error_GenericInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanál sa nepodarilo pripojiť. Skúste to znova.`)
};

export const channels_error_no_accounts = /** @type {(inputs: Channels_Error_No_AccountsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Žiadny účet nebol sprístupnený. Pripojte kanál znova a vyberte aspoň jednu stránku, na ktorej môžete uverejňovať príspevky.`)
};

export const channels_error_provider_denied = /** @type {(inputs: Channels_Error_Provider_DeniedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pripojenie bolo v sieti zrušené.`)
};

export const channels_error_provider_error = /** @type {(inputs: Channels_Error_Provider_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sieť pripojenie nedokončila. Skúste to znova.`)
};

export const channels_error_server_error = /** @type {(inputs: Channels_Error_Server_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanál sa nepodarilo uložiť. Skúste to znova.`)
};

export const channels_error_session_mismatch = /** @type {(inputs: Channels_Error_Session_MismatchInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pripojenie sa dokončilo pod iným prihlásením. Začnite znova.`)
};

export const channels_error_state_invalid = /** @type {(inputs: Channels_Error_State_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz na pripojenie vypršal alebo už bol použitý. Začnite znova.`)
};

export const channels_error_too_many_accounts = /** @type {(inputs: Channels_Error_Too_Many_AccountsInputs) => LocalizedString} */ (i) => {
	const maxPlural = __paraglideRegistry.plural("sk", i?.max, {}, true);
	if (maxPlural === "one") return /** @type {LocalizedString} */ (`Sprístupnili ste priveľa účtov. Pripojte kanál znova a vyberte najviac ${i?.max} účet.`);
	if (maxPlural === "few") return /** @type {LocalizedString} */ (`Sprístupnili ste priveľa účtov. Pripojte kanál znova a vyberte najviac ${i?.max} účty.`);
	if (maxPlural === "many") return /** @type {LocalizedString} */ (`Sprístupnili ste priveľa účtov. Pripojte kanál znova a vyberte najviac ${i?.max} účtu.`);
	return /** @type {LocalizedString} */ (`Sprístupnili ste priveľa účtov. Pripojte kanál znova a vyberte najviac ${i?.max} účtov.`)
};

export const channels_followers = /** @type {(inputs: Channels_FollowersInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Sledovatelia: ${i?.value}`)
};

export const channels_followers_change = /** @type {(inputs: Channels_Followers_ChangeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.change} za 30 dní`)
};

export const channels_google_access = /** @type {(inputs: Channels_Google_AccessInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Spravovať prístup v účte Google`)
};

export const channels_google_privacy = /** @type {(inputs: Channels_Google_PrivacyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pravidlá ochrany súkromia Google`)
};

export const channels_groups_edit = /** @type {(inputs: Channels_Groups_EditInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skupiny`)
};

export const channels_groups_edit_of = /** @type {(inputs: Channels_Groups_Edit_OfInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Upraviť skupiny kanála ${i?.name}`)
};

export const channels_groups_of = /** @type {(inputs: Channels_Groups_OfInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Skupiny kanála ${i?.name}`)
};

export const channels_handle_label = /** @type {(inputs: Channels_Handle_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše používateľské meno (nepovinné)`)
};

export const channels_handle_placeholder = /** @type {(inputs: Channels_Handle_PlaceholderInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`vasemeno.bsky.social`)
};

export const channels_insights_reconnect = /** @type {(inputs: Channels_Insights_ReconnectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Znova pripojte kanál a získajte podrobné štatistiky`)
};

export const channels_not_set_up = /** @type {(inputs: Channels_Not_Set_UpInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatiaľ nenastavené`)
};

export const channels_open_profile = /** @type {(inputs: Channels_Open_ProfileInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Otvoriť profil`)
};

export const channels_pick_body = /** @type {(inputs: Channels_Pick_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyberte kanály, do ktorých má Kronaut uverejňovať. Ďalšie môžete pripojiť neskôr.`)
};

export const channels_pick_confirm = /** @type {(inputs: Channels_Pick_ConfirmInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Pripojiť ${i?.count} kanál`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Pripojiť ${i?.count} kanály`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Pripojiť ${i?.count} kanála`);
	return /** @type {LocalizedString} */ (`Pripojiť ${i?.count} kanálov`)
};

export const channels_pick_connected = /** @type {(inputs: Channels_Pick_ConnectedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} kanál je pripojený.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} kanály sú pripojené.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} kanála je pripojených.`);
	return /** @type {LocalizedString} */ (`${i?.count} kanálov je pripojených.`)
};

export const channels_pick_expired = /** @type {(inputs: Channels_Pick_ExpiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Platnosť výberu vypršala. Spustite pripojenie znova a vyberte kanály.`)
};

export const channels_pick_title = /** @type {(inputs: Channels_Pick_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyberte kanály na pripojenie`)
};

export const channels_queue = /** @type {(inputs: Channels_QueueInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Front`)
};

export const channels_ready = /** @type {(inputs: Channels_ReadyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pripravené na pripojenie`)
};

export const channels_reconnect = /** @type {(inputs: Channels_ReconnectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Znova pripojiť`)
};

export const channels_server_invalid = /** @type {(inputs: Channels_Server_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zadajte názov servera, napríklad mastodon.social.`)
};

export const channels_server_label = /** @type {(inputs: Channels_Server_LabelInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Váš server ${i?.name}`)
};

export const channels_server_placeholder = /** @type {(inputs: Channels_Server_PlaceholderInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`mastodon.social`)
};

export const channels_server_rate_limited = /** @type {(inputs: Channels_Server_Rate_LimitedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V poslednom čase sa nastavilo priveľa serverov. Skúste to znova o hodinu.`)
};

export const channels_server_rejected = /** @type {(inputs: Channels_Server_RejectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento server Kronaut neprijal. Skontrolujte názov alebo skúste iný server.`)
};

export const channels_server_unreachable = /** @type {(inputs: Channels_Server_UnreachableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K tomuto serveru sa nepodarilo pripojiť. Skúste to neskôr.`)
};

export const channels_setup_ask = /** @type {(inputs: Channels_Setup_AskInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`O nastavenie siete, ktorú potrebujete, požiadajte prevádzkovateľa tohto servera.`)
};

export const channels_setup_ask_rest = /** @type {(inputs: Channels_Setup_Ask_RestInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Siete s odkazom si môžete nastaviť sami. O ostatné požiadajte prevádzkovateľa tohto servera.`)
};

export const channels_setup_check_own_app = /** @type {(inputs: Channels_Setup_Check_Own_AppInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Opraviť vlastnú aplikáciu`)
};

export const channels_setup_docs = /** @type {(inputs: Channels_Setup_DocsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Väčšina sietí najprv potrebuje aplikáciu na tomto serveri. Ak server prevádzkujete, postupujte podľa návodu. Ak nie, obráťte sa na jeho prevádzkovateľa.`)
};

export const channels_setup_here = /** @type {(inputs: Channels_Setup_HereInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Väčšina sietí najprv potrebuje aplikáciu na tomto serveri. Vyberte sieť a zobrazia sa kroky.`)
};

export const channels_setup_open_guide = /** @type {(inputs: Channels_Setup_Open_GuideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Návod na nastavenie`)
};

export const channels_setup_own_app = /** @type {(inputs: Channels_Setup_Own_AppInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pridať vlastnú aplikáciu`)
};

export const channels_shorten_links = /** @type {(inputs: Channels_Shorten_LinksInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skracovať odkazy`)
};

export const channels_shorten_links_off = /** @type {(inputs: Channels_Shorten_Links_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkazy v tomto kanáli sa nebudú skracovať`)
};

export const channels_shorten_links_on = /** @type {(inputs: Channels_Shorten_Links_OnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkazy v tomto kanáli sa budú skracovať`)
};

export const channels_signature = /** @type {(inputs: Channels_SignatureInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Podpis`)
};

export const channels_signature_named = /** @type {(inputs: Channels_Signature_NamedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Podpis: ${i?.name}`)
};

export const channels_signature_none = /** @type {(inputs: Channels_Signature_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Žiadny`)
};

export const channels_signature_saved = /** @type {(inputs: Channels_Signature_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Podpis sa uložil`)
};

export const channels_subtitle = /** @type {(inputs: Channels_SubtitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sociálne účty, na ktoré tento pracovný priestor publikuje.`)
};

export const channels_title = /** @type {(inputs: Channels_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanály`)
};

export const channels_youtube_terms = /** @type {(inputs: Channels_Youtube_TermsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zmluvné podmienky YouTube`)
};

export const queue_add = /** @type {(inputs: Queue_AddInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pridať čas`)
};

export const queue_evergreen = /** @type {(inputs: Queue_EvergreenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Voľné termíny sa 24 h vopred doplnia nadčasovými príspevkami.`)
};

export const queue_saved = /** @type {(inputs: Queue_SavedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Front bol uložený.`)
};

export const standing_row_title = /** @type {(inputs: Standing_Row_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Trvalé schválenie pre API kľúč`)
};
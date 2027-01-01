/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} App_Added_Notice_BodyInputs */
/** @typedef {{}} App_Added_Notice_ExpectedInputs */
/** @typedef {{}} App_Added_Notice_SubjectInputs */
/** @typedef {{}} App_Added_Notice_UnexpectedInputs */
/** @typedef {{}} App_Removed_Notice_BodyInputs */
/** @typedef {{}} App_Removed_Notice_ExpectedInputs */
/** @typedef {{}} App_Removed_Notice_SubjectInputs */
/** @typedef {{}} App_Removed_Notice_UnexpectedInputs */
/** @typedef {{}} Codes_Off_Notice_BodyInputs */
/** @typedef {{}} Codes_Off_Notice_ExpectedInputs */
/** @typedef {{}} Codes_Off_Notice_SubjectInputs */
/** @typedef {{}} Codes_Off_Notice_UnexpectedInputs */
/** @typedef {{}} Codes_Renewed_Notice_BodyInputs */
/** @typedef {{}} Codes_Renewed_Notice_ExpectedInputs */
/** @typedef {{}} Codes_Renewed_Notice_SubjectInputs */
/** @typedef {{}} Codes_Renewed_Notice_UnexpectedInputs */
/** @typedef {{ workspace: NonNullable<unknown>, date: NonNullable<unknown> }} Deletion_Requested_BodyInputs */
/** @typedef {{}} Deletion_Requested_ClosedInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Deletion_Requested_SubjectInputs */
/** @typedef {{ url: NonNullable<unknown> }} Deletion_Requested_UndoInputs */
/** @typedef {{}} Deletion_Requested_UnexpectedInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Email_FooterInputs */
/** @typedef {{ url: NonNullable<unknown> }} Email_ManageInputs */
/** @typedef {{ url: NonNullable<unknown> }} Email_OpenInputs */
/** @typedef {{ excerpt: NonNullable<unknown> }} Email_PostInputs */
/** @typedef {{ url: NonNullable<unknown> }} Email_VideoInputs */
/** @typedef {{ url: NonNullable<unknown> }} Email_Video_OnlyInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Export_Gone_BodyInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Export_Gone_SubjectInputs */
/** @typedef {{ url: NonNullable<unknown> }} Export_Gone_UnexpectedInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Export_Ready_BodyInputs */
/** @typedef {{}} Export_Ready_ExpiryInputs */
/** @typedef {{ url: NonNullable<unknown> }} Export_Ready_OpenInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Export_Ready_SubjectInputs */
/** @typedef {{}} Export_Ready_UnexpectedInputs */
/** @typedef {{}} Factor_Added_Notice_BodyInputs */
/** @typedef {{}} Factor_Added_Notice_ExpectedInputs */
/** @typedef {{}} Factor_Added_Notice_SubjectInputs */
/** @typedef {{}} Factor_Added_Notice_UnexpectedInputs */
/** @typedef {{}} Factor_Cleared_Notice_BodyInputs */
/** @typedef {{}} Factor_Cleared_Notice_ExpectedInputs */
/** @typedef {{}} Factor_Cleared_Notice_SubjectInputs */
/** @typedef {{}} Factor_Cleared_Notice_UnexpectedInputs */
/** @typedef {{}} Factor_Removed_Notice_BodyInputs */
/** @typedef {{}} Factor_Removed_Notice_ExpectedInputs */
/** @typedef {{}} Factor_Removed_Notice_SubjectInputs */
/** @typedef {{}} Factor_Removed_Notice_UnexpectedInputs */
/** @typedef {{}} Factor_Replaced_Notice_BodyInputs */
/** @typedef {{}} Factor_Replaced_Notice_ExpectedInputs */
/** @typedef {{}} Factor_Replaced_Notice_SubjectInputs */
/** @typedef {{}} Factor_Replaced_Notice_UnexpectedInputs */
/** @typedef {{}} First_Passkey_Notice_BodyInputs */
/** @typedef {{}} First_Passkey_Notice_ExpectedInputs */
/** @typedef {{}} First_Passkey_Notice_UnexpectedInputs */
/** @typedef {{}} First_Password_AgainInputs */
/** @typedef {{}} First_Password_BodyInputs */
/** @typedef {{}} First_Password_ExpiryInputs */
/** @typedef {{ url: NonNullable<unknown> }} First_Password_OpenInputs */
/** @typedef {{}} First_Password_PrivateInputs */
/** @typedef {{}} First_Password_SubjectInputs */
/** @typedef {{}} Last_Passkey_Removed_Notice_BodyInputs */
/** @typedef {{}} Last_Passkey_Removed_Notice_ExpectedInputs */
/** @typedef {{}} Last_Passkey_Removed_Notice_SubjectInputs */
/** @typedef {{}} Last_Passkey_Removed_Notice_UnexpectedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Meta_Status_CompletedInputs */
/** @typedef {{}} Meta_Status_KeptInputs */
/** @typedef {{}} Meta_Status_NoneInputs */
/** @typedef {{}} Meta_Status_ReceivedInputs */
/** @typedef {{}} Meta_Status_UnknownInputs */
/** @typedef {{}} Passkey_Added_Notice_BodyInputs */
/** @typedef {{}} Passkey_Added_Notice_ExpectedInputs */
/** @typedef {{}} Passkey_Added_Notice_SubjectInputs */
/** @typedef {{}} Passkey_Added_Notice_UnexpectedInputs */
/** @typedef {{}} Passkey_Removed_Notice_BodyInputs */
/** @typedef {{}} Passkey_Removed_Notice_ExpectedInputs */
/** @typedef {{}} Passkey_Removed_Notice_SubjectInputs */
/** @typedef {{}} Passkey_Removed_Notice_UnexpectedInputs */
/** @typedef {{}} Password_Notice_BodyInputs */
/** @typedef {{}} Password_Notice_ExpectedInputs */
/** @typedef {{}} Password_Notice_SubjectInputs */
/** @typedef {{}} Password_Notice_UnexpectedInputs */
/** @typedef {{ code: NonNullable<unknown> }} Review_Code_BodyInputs */
/** @typedef {{}} Review_Code_ExpiryInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Review_Code_SubjectInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Review_Invite_BodyInputs */
/** @typedef {{ url: NonNullable<unknown> }} Review_Invite_OpenInputs */
/** @typedef {{}} Review_Invite_PrivateInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Review_Invite_SubjectInputs */
/** @typedef {{}} Setup_Link_BodyInputs */
/** @typedef {{}} Setup_Link_ExpiryInputs */
/** @typedef {{ url: NonNullable<unknown> }} Setup_Link_OpenInputs */
/** @typedef {{}} Setup_Link_SubjectInputs */
/** @typedef {{}} Setup_Link_UnexpectedInputs */
/** @typedef {{}} Wrong_Codes_Notice_BodyInputs */
/** @typedef {{}} Wrong_Codes_Notice_ExpectedInputs */
/** @typedef {{}} Wrong_Codes_Notice_SubjectInputs */
/** @typedef {{}} Wrong_Codes_Notice_UnexpectedInputs */
import * as __paraglideRegistry from "../registry.js"


export const app_added_notice_body = /** @type {(inputs: App_Added_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Do účtu Kronaut se teď můžete přihlásit i heslem a kódem z ověřovací aplikace. Záložní kódy se nezměnily.`)
};

export const app_added_notice_expected = /** @type {(inputs: App_Added_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to byli vy, nemusíte dělat nic.`)
};

export const app_added_notice_subject = /** @type {(inputs: App_Added_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K vašemu účtu Kronaut přibyla ověřovací aplikace`)
};

export const app_added_notice_unexpected = /** @type {(inputs: App_Added_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to nebyli vy, do vašeho účtu se umí dostat někdo jiný. Hned se ozvěte správci tohoto Kronautu.`)
};

export const app_removed_notice_body = /** @type {(inputs: App_Removed_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kódem z ověřovací aplikace se už do účtu Kronaut nepřihlásíte. Staré záložní kódy neplatí, nové vám Kronaut ukázal hned po změně. Na ostatních zařízeních jsme vás odhlásili.`)
};

export const app_removed_notice_expected = /** @type {(inputs: App_Removed_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to byli vy, uložte si nové záložní kódy na bezpečné místo.`)
};

export const app_removed_notice_subject = /** @type {(inputs: App_Removed_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Z vašeho účtu Kronaut zmizela ověřovací aplikace`)
};

export const app_removed_notice_unexpected = /** @type {(inputs: App_Removed_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to nebyli vy, hned si změňte heslo a ozvěte se správci tohoto Kronautu.`)
};

export const codes_off_notice_body = /** @type {(inputs: Codes_Off_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Po 100 nesprávných kódech za sebou Kronaut tento druh přihlašovacího kódu pro váš účet vypnul.`)
};

export const codes_off_notice_expected = /** @type {(inputs: Codes_Off_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Znovu ho zapnete, když se přihlásíte jinak: přístupovým klíčem nebo druhým druhem kódu (z ověřovací aplikace nebo záložním). Pokud nefunguje nic z toho, obraťte se na správce tohoto Kronautu.`)
};

export const codes_off_notice_subject = /** @type {(inputs: Codes_Off_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přihlašovací kódy k vašemu účtu Kronaut jsou vypnuté`)
};

export const codes_off_notice_unexpected = /** @type {(inputs: Codes_Off_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to nebyli vy, někdo zná vaše heslo. Nejdřív se přihlaste jiným způsobem a pak si v nastavení účtu změňte heslo. Pokud se přihlásit nejde, hned požádejte o pomoc správce tohoto Kronautu.`)
};

export const codes_renewed_notice_body = /** @type {(inputs: Codes_Renewed_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K vašemu účtu Kronaut byly vytvořeny nové záložní kódy. Staré už nefungují.`)
};

export const codes_renewed_notice_expected = /** @type {(inputs: Codes_Renewed_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to byli vy, uložte si nové kódy na bezpečné místo.`)
};

export const codes_renewed_notice_subject = /** @type {(inputs: Codes_Renewed_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nové záložní kódy k vašemu účtu Kronaut`)
};

export const codes_renewed_notice_unexpected = /** @type {(inputs: Codes_Renewed_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to nebyli vy, do vašeho účtu se umí dostat někdo jiný. Hned si změňte heslo a ozvěte se správci tohoto Kronautu.`)
};

export const deletion_requested_body = /** @type {(inputs: Deletion_Requested_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vlastník požádal o smazání pracovního prostoru ${i?.workspace}. Kronaut ho po ${i?.date} trvale smaže i s příspěvky, médii, kanály a členy.`)
};

export const deletion_requested_closed = /** @type {(inputs: Deletion_Requested_ClosedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Do té doby je prostor zavřený: nikdo ho neotevře a nic dalšího se z něj nezveřejní. Příspěvky, které už na sítích jsou, tam zůstanou.`)
};

export const deletion_requested_subject = /** @type {(inputs: Deletion_Requested_SubjectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Prostor ${i?.workspace} bude smazán`)
};

export const deletion_requested_undo = /** @type {(inputs: Deletion_Requested_UndoInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Do té doby může smazání zrušit kterýkoli vlastník. Přihlaste se a zvolte „Zrušit smazání“: ${i?.url}`)
};

export const deletion_requested_unexpected = /** @type {(inputs: Deletion_Requested_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento e-mail dostává každý vlastník a je poslední, který o tomto prostoru pošleme.`)
};

export const email_footer = /** @type {(inputs: Email_FooterInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Tento e-mail vám posíláme, protože patříte do pracovního prostoru ${i?.workspace} v Kronautu.`)
};

export const email_manage = /** @type {(inputs: Email_ManageInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vyberte si, které e-maily chcete dostávat: ${i?.url}`)
};

export const email_open = /** @type {(inputs: Email_OpenInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Otevřít v Kronautu: ${i?.url}`)
};

export const email_post = /** @type {(inputs: Email_PostInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Příspěvek: ${i?.excerpt}`)
};

export const email_video = /** @type {(inputs: Email_VideoInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Podívejte se na video. Pokud úvodní obrázek chybí, můžete ho tam nastavit ručně: ${i?.url}`)
};

export const email_video_only = /** @type {(inputs: Email_Video_OnlyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Otevřít video: ${i?.url}`)
};

export const export_gone_body = /** @type {(inputs: Export_Gone_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vlastník vytvořil kopii dat a médií pracovního prostoru ${i?.workspace}. Soubor je už smazaný, předtím si ho ale mohl někdo stáhnout.`)
};

export const export_gone_subject = /** @type {(inputs: Export_Gone_SubjectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vznikl export prostoru ${i?.workspace}`)
};

export const export_gone_unexpected = /** @type {(inputs: Export_Gone_UnexpectedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Tento e-mail dostává každý vlastník. Pokud nevíte, kdo o export požádal, podívejte se sem: ${i?.url}`)
};

export const export_ready_body = /** @type {(inputs: Export_Ready_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kopie dat a médií pracovního prostoru ${i?.workspace} je připravená ke stažení.`)
};

export const export_ready_expiry = /** @type {(inputs: Export_Ready_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut soubor smaže 3 dny po jeho vytvoření, případně dříve: až bude hotový novější export, nebo když je potřeba smazat údaje, které obsahuje. Stáhnout ho mohou jen vlastníci prostoru.`)
};

export const export_ready_open = /** @type {(inputs: Export_Ready_OpenInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Stáhněte si ji v Kronautu: ${i?.url}`)
};

export const export_ready_subject = /** @type {(inputs: Export_Ready_SubjectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Export prostoru ${i?.workspace} je připravený`)
};

export const export_ready_unexpected = /** @type {(inputs: Export_Ready_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento e-mail dostává každý vlastník. Pokud nevíte, kdo o export požádal, otevřete tuto stránku: uvidíte tam jeho jméno a soubor můžete smazat.`)
};

export const factor_added_notice_body = /** @type {(inputs: Factor_Added_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K přihlášení do Kronautu teď potřebujete i kód z ověřovací aplikace. Na ostatních zařízeních jsme vás odhlásili.`)
};

export const factor_added_notice_expected = /** @type {(inputs: Factor_Added_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to byli vy, uložte si záložní kódy na bezpečné místo. Budete je potřebovat, když ztratíte telefon.`)
};

export const factor_added_notice_subject = /** @type {(inputs: Factor_Added_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K vašemu účtu Kronaut přibyla ověřovací aplikace`)
};

export const factor_added_notice_unexpected = /** @type {(inputs: Factor_Added_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to nebyli vy, má vaše přihlášení v rukou někdo jiný. Hned se ozvěte správci tohoto Kronautu.`)
};

export const factor_cleared_notice_body = /** @type {(inputs: Factor_Cleared_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Správce tohoto Kronautu zrušil všechny druhé kroky vašeho přihlášení (přístupové klíče, ověřovací aplikaci i záložní kódy) a odhlásil vás ze všech zařízení. K přihlášení do účtu teď stačí heslo.`)
};

export const factor_cleared_notice_expected = /** @type {(inputs: Factor_Cleared_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste o to požádali, přihlaste se heslem.`)
};

export const factor_cleared_notice_subject = /** @type {(inputs: Factor_Cleared_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Druhý krok přihlášení do Kronautu byl zrušen`)
};

export const factor_cleared_notice_unexpected = /** @type {(inputs: Factor_Cleared_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste o to nežádali, hned se ozvěte správci tohoto Kronautu.`)
};

export const factor_removed_notice_body = /** @type {(inputs: Factor_Removed_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ověřovací aplikace a záložní kódy byly z vašeho účtu Kronaut odstraněny. K přihlášení teď stačí samotné heslo. Na ostatních zařízeních jsme vás odhlásili.`)
};

export const factor_removed_notice_expected = /** @type {(inputs: Factor_Removed_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to byli vy, nemusíte dělat nic.`)
};

export const factor_removed_notice_subject = /** @type {(inputs: Factor_Removed_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Z vašeho účtu Kronaut zmizela ověřovací aplikace`)
};

export const factor_removed_notice_unexpected = /** @type {(inputs: Factor_Removed_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to nebyli vy, hned si změňte heslo a ozvěte se správci tohoto Kronautu.`)
};

export const factor_replaced_notice_body = /** @type {(inputs: Factor_Replaced_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ověřovací aplikace vašeho účtu Kronaut byla vyměněna. Stará aplikace ani staré záložní kódy už nefungují a na ostatních zařízeních jsme vás odhlásili.`)
};

export const factor_replaced_notice_expected = /** @type {(inputs: Factor_Replaced_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to byli vy, uložte si nové záložní kódy na bezpečné místo.`)
};

export const factor_replaced_notice_subject = /** @type {(inputs: Factor_Replaced_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ověřovací aplikace ve vašem účtu Kronaut se změnila`)
};

export const factor_replaced_notice_unexpected = /** @type {(inputs: Factor_Replaced_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to nebyli vy, má vaše přihlášení v rukou někdo jiný. Hned se ozvěte správci tohoto Kronautu.`)
};

export const first_passkey_notice_body = /** @type {(inputs: First_Passkey_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Váš účet Kronaut má teď přístupový klíč. Přihlásíte se jím bez hesla a samotné heslo už účet neotevře. Na ostatních zařízeních jsme vás odhlásili.`)
};

export const first_passkey_notice_expected = /** @type {(inputs: First_Passkey_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to byli vy, uložte si záložní kódy na bezpečné místo. Budete je potřebovat, když ztratíte zařízení s klíčem.`)
};

export const first_passkey_notice_unexpected = /** @type {(inputs: First_Passkey_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to nebyli vy, má vaše přihlášení v rukou někdo jiný. Hned se ozvěte správci tohoto Kronautu.`)
};

export const first_password_again = /** @type {(inputs: First_Password_AgainInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud se před Kronautem objeví stránka, která chce přihlášení nebo kód, nejdřív ji vyplňte a pak otevřete odkaz z tohoto e-mailu znovu.`)
};

export const first_password_body = /** @type {(inputs: First_Password_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V Kronautu, kde se plánují a zveřejňují příspěvky na sociální sítě, pro vás někdo vytvořil účet.`)
};

export const first_password_expiry = /** @type {(inputs: First_Password_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz funguje jednou a platí 3 dny. Pokud už nefunguje, požádejte o nový toho, kdo tento Kronaut provozuje.`)
};

export const first_password_open = /** @type {(inputs: First_Password_OpenInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Otevřete tento odkaz a zvolte si heslo: ${i?.url}`)
};

export const first_password_private = /** @type {(inputs: First_Password_PrivateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento e-mail nepřeposílejte: heslo si může zvolit každý, kdo má odkaz. Pokud jste ho nečekali, ignorujte ho.`)
};

export const first_password_subject = /** @type {(inputs: First_Password_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastavte si heslo do Kronautu`)
};

export const last_passkey_removed_notice_body = /** @type {(inputs: Last_Passkey_Removed_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poslední přístupový klíč a záložní kódy byly z vašeho účtu Kronaut odstraněny. K přihlášení teď stačí samotné heslo. Na ostatních zařízeních jsme vás odhlásili.`)
};

export const last_passkey_removed_notice_expected = /** @type {(inputs: Last_Passkey_Removed_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to byli vy, smažte klíč i ve správci hesel nebo na bezpečnostním klíči.`)
};

export const last_passkey_removed_notice_subject = /** @type {(inputs: Last_Passkey_Removed_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Z vašeho účtu Kronaut zmizel poslední přístupový klíč`)
};

export const last_passkey_removed_notice_unexpected = /** @type {(inputs: Last_Passkey_Removed_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to nebyli vy, hned si změňte heslo a ozvěte se správci tohoto Kronautu.`)
};

export const meta_status_completed = /** @type {(inputs: Meta_Status_CompletedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Hotovo. Kronaut smazal údaje z ${i?.count} kanálu.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Hotovo. Kronaut smazal údaje z ${i?.count} kanálů.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Hotovo. Kronaut smazal údaje z ${i?.count} kanálu.`);
	return /** @type {LocalizedString} */ (`Hotovo. Kronaut smazal údaje z ${i?.count} kanálů.`)
};

export const meta_status_kept = /** @type {(inputs: Meta_Status_KeptInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvky vytvořené v Kronautu zůstávají, protože patří pracovnímu prostoru, ve kterém vznikly. Zůstávají i identifikátory, které účtu a jeho příspěvkům přidělila Meta: Kronaut podle nich pozná kanál, když ho někdo znovu připojí, a doloží jimi, že příspěvek vyšel. Chcete-li odstranit i tyto údaje, obraťte se na vlastníka pracovního prostoru nebo na provozovatele tohoto Kronautu.`)
};

export const meta_status_none = /** @type {(inputs: Meta_Status_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut nenašel žádný kanál propojený s tímto účtem Meta. Kanál připojený před zavedením této funkce nelze přiřadit: vlastník pracovního prostoru ho může odpojit nebo jednou znovu připojit.`)
};

export const meta_status_received = /** @type {(inputs: Meta_Status_ReceivedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut přijal vaši žádost a maže vaše údaje.`)
};

export const meta_status_unknown = /** @type {(inputs: Meta_Status_UnknownInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Neznámý potvrzovací kód.`)
};

export const passkey_added_notice_body = /** @type {(inputs: Passkey_Added_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Do vašeho účtu Kronaut se teď dá přihlásit novým přístupovým klíčem, bez hesla.`)
};

export const passkey_added_notice_expected = /** @type {(inputs: Passkey_Added_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to byli vy, nemusíte dělat nic.`)
};

export const passkey_added_notice_subject = /** @type {(inputs: Passkey_Added_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K vašemu účtu Kronaut přibyl přístupový klíč`)
};

export const passkey_added_notice_unexpected = /** @type {(inputs: Passkey_Added_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to nebyli vy, do vašeho účtu se umí dostat někdo jiný. Hned se ozvěte správci tohoto Kronautu.`)
};

export const passkey_removed_notice_body = /** @type {(inputs: Passkey_Removed_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jeden z přístupových klíčů vašeho účtu Kronaut už k přihlášení nefunguje. Neplatí ani staré záložní kódy, nové vám Kronaut ukázal hned po změně. Na ostatních zařízeních jsme vás odhlásili.`)
};

export const passkey_removed_notice_expected = /** @type {(inputs: Passkey_Removed_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to byli vy, smažte ho i ve správci hesel nebo na bezpečnostním klíči.`)
};

export const passkey_removed_notice_subject = /** @type {(inputs: Passkey_Removed_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Z vašeho účtu Kronaut zmizel přístupový klíč`)
};

export const passkey_removed_notice_unexpected = /** @type {(inputs: Passkey_Removed_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to nebyli vy, hned si změňte heslo a ozvěte se správci tohoto Kronautu.`)
};

export const password_notice_body = /** @type {(inputs: Password_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Heslo k vašemu účtu v Kronautu se změnilo a na ostatních zařízeních jste byli odhlášeni.`)
};

export const password_notice_expected = /** @type {(inputs: Password_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to byli vy, nemusíte nic dělat.`)
};

export const password_notice_subject = /** @type {(inputs: Password_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše heslo do Kronautu se změnilo`)
};

export const password_notice_unexpected = /** @type {(inputs: Password_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to nebyli vy, hned požádejte provozovatele tohoto Kronautu o odkaz k obnovení hesla.`)
};

export const review_code_body = /** @type {(inputs: Review_Code_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Zadejte tento kód, pokud chcete příspěvky schválit nebo zamítnout: ${i?.code}`)
};

export const review_code_expiry = /** @type {(inputs: Review_Code_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kód platí 10 minut. Pokud jste o něj nežádali, tento e-mail ignorujte.`)
};

export const review_code_subject = /** @type {(inputs: Review_Code_SubjectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Váš kód pro kontrolu pro ${i?.workspace}`)
};

export const review_invite_body = /** @type {(inputs: Review_Invite_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Pracovní prostor ${i?.workspace} vás v Kronautu žádá o kontrolu příspěvků. Účet k tomu nepotřebujete.`)
};

export const review_invite_open = /** @type {(inputs: Review_Invite_OpenInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Otevřít kontrolu: ${i?.url}`)
};

export const review_invite_private = /** @type {(inputs: Review_Invite_PrivateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento e-mail nikomu nepřeposílejte: kdo má odkaz, může si tyto příspěvky přečíst.`)
};

export const review_invite_subject = /** @type {(inputs: Review_Invite_SubjectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Příspěvky z ${i?.workspace} čekají na vaši kontrolu`)
};

export const setup_link_body = /** @type {(inputs: Setup_Link_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Požádali jste o přidání druhého kroku přihlášení ke svému účtu Kronaut: přístupového klíče nebo ověřovací aplikace.`)
};

export const setup_link_expiry = /** @type {(inputs: Setup_Link_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz funguje jednou a platí 15 minut.`)
};

export const setup_link_open = /** @type {(inputs: Setup_Link_OpenInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Otevřete tento odkaz a pokračujte zadáním hesla: ${i?.url}`)
};

export const setup_link_subject = /** @type {(inputs: Setup_Link_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastavte si druhý krok přihlášení do Kronautu`)
};

export const setup_link_unexpected = /** @type {(inputs: Setup_Link_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste o to nežádali, je ve vašem účtu přihlášený někdo jiný. Odkaz neotevírejte a změňte si heslo v nastavení účtu.`)
};

export const wrong_codes_notice_body = /** @type {(inputs: Wrong_Codes_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Někdo zadal správné heslo k vašemu účtu Kronaut a potom pětkrát za sebou nesprávný přihlašovací kód.`)
};

export const wrong_codes_notice_expected = /** @type {(inputs: Wrong_Codes_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to byli vy, nemusíte dělat nic. Zkontrolujte, jestli má váš telefon správný čas.`)
};

export const wrong_codes_notice_subject = /** @type {(inputs: Wrong_Codes_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nesprávné přihlašovací kódy k vašemu účtu Kronaut`)
};

export const wrong_codes_notice_unexpected = /** @type {(inputs: Wrong_Codes_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokud jste to nebyli vy, někdo zná vaše heslo. Hned si ho změňte v nastavení účtu, nebo požádejte správce tohoto Kronautu o odkaz na nové heslo.`)
};
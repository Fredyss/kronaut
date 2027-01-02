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
	return /** @type {LocalizedString} */ (`Do účtu Kronaut sa odteraz môžete prihlásiť aj heslom a kódom z overovacej aplikácie. Záložné kódy sa nezmenili.`)
};

export const app_added_notice_expected = /** @type {(inputs: App_Added_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to boli vy, nemusíte robiť nič.`)
};

export const app_added_notice_subject = /** @type {(inputs: App_Added_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K vášmu účtu Kronaut pribudla overovacia aplikácia`)
};

export const app_added_notice_unexpected = /** @type {(inputs: App_Added_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to neboli vy, do vášho účtu sa vie dostať niekto iný. Hneď sa ozvite správcovi tohto Kronautu.`)
};

export const app_removed_notice_body = /** @type {(inputs: App_Removed_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kódom z overovacej aplikácie sa už do účtu Kronaut neprihlásite. Staré záložné kódy neplatia, nové vám Kronaut ukázal hneď po zmene. Na ostatných zariadeniach sme vás odhlásili.`)
};

export const app_removed_notice_expected = /** @type {(inputs: App_Removed_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to boli vy, odložte si nové záložné kódy na bezpečné miesto.`)
};

export const app_removed_notice_subject = /** @type {(inputs: App_Removed_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Z vášho účtu Kronaut zmizla overovacia aplikácia`)
};

export const app_removed_notice_unexpected = /** @type {(inputs: App_Removed_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to neboli vy, hneď si zmeňte heslo a ozvite sa správcovi tohto Kronautu.`)
};

export const codes_off_notice_body = /** @type {(inputs: Codes_Off_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Po 100 nesprávnych kódoch za sebou Kronaut tento druh prihlasovacieho kódu pre váš účet vypol.`)
};

export const codes_off_notice_expected = /** @type {(inputs: Codes_Off_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Znova ho zapnete, keď sa prihlásite inak: prístupovým kľúčom alebo druhým druhom kódu (z overovacej aplikácie alebo záložným). Ak nefunguje nič z toho, obráťte sa na správcu tohto Kronautu.`)
};

export const codes_off_notice_subject = /** @type {(inputs: Codes_Off_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Prihlasovacie kódy k vášmu účtu Kronaut sú vypnuté`)
};

export const codes_off_notice_unexpected = /** @type {(inputs: Codes_Off_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to neboli vy, niekto pozná vaše heslo. Najprv sa prihláste iným spôsobom a potom si v nastaveniach účtu zmeňte heslo. Ak sa prihlásiť nedá, hneď požiadajte o pomoc správcu tohto Kronautu.`)
};

export const codes_renewed_notice_body = /** @type {(inputs: Codes_Renewed_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K vášmu účtu Kronaut boli vytvorené nové záložné kódy. Staré už nefungujú.`)
};

export const codes_renewed_notice_expected = /** @type {(inputs: Codes_Renewed_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to boli vy, odložte si nové kódy na bezpečné miesto.`)
};

export const codes_renewed_notice_subject = /** @type {(inputs: Codes_Renewed_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nové záložné kódy k vášmu účtu Kronaut`)
};

export const codes_renewed_notice_unexpected = /** @type {(inputs: Codes_Renewed_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to neboli vy, do vášho účtu sa vie dostať niekto iný. Hneď si zmeňte heslo a ozvite sa správcovi tohto Kronautu.`)
};

export const deletion_requested_body = /** @type {(inputs: Deletion_Requested_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vlastník požiadal o odstránenie pracovného priestoru ${i?.workspace}. Kronaut ho po ${i?.date} natrvalo odstráni aj s príspevkami, médiami, kanálmi a členmi.`)
};

export const deletion_requested_closed = /** @type {(inputs: Deletion_Requested_ClosedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Dovtedy je priestor zatvorený: nikto ho neotvorí a nič ďalšie sa z neho nezverejní. Príspevky, ktoré už sú na sieťach, tam zostanú.`)
};

export const deletion_requested_subject = /** @type {(inputs: Deletion_Requested_SubjectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Priestor ${i?.workspace} bude odstránený`)
};

export const deletion_requested_undo = /** @type {(inputs: Deletion_Requested_UndoInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Do tohto času môže odstránenie zrušiť ktorýkoľvek vlastník. Prihláste sa a zvoľte „Zrušiť odstránenie“: ${i?.url}`)
};

export const deletion_requested_unexpected = /** @type {(inputs: Deletion_Requested_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento e-mail dostáva každý vlastník a je posledný, ktorý o tomto priestore pošleme.`)
};

export const email_footer = /** @type {(inputs: Email_FooterInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Tento e-mail vám posielame, lebo patríte do pracovného priestoru ${i?.workspace} v Kronaute.`)
};

export const email_manage = /** @type {(inputs: Email_ManageInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vyberte si, ktoré e-maily chcete dostávať: ${i?.url}`)
};

export const email_open = /** @type {(inputs: Email_OpenInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Otvoriť v Kronaute: ${i?.url}`)
};

export const email_post = /** @type {(inputs: Email_PostInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Príspevok: ${i?.excerpt}`)
};

export const email_video = /** @type {(inputs: Email_VideoInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Pozrite sa na video. Ak titulný obrázok chýba, môžete ho tam nastaviť ručne: ${i?.url}`)
};

export const email_video_only = /** @type {(inputs: Email_Video_OnlyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Otvoriť video: ${i?.url}`)
};

export const export_gone_body = /** @type {(inputs: Export_Gone_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vlastník vytvoril kópiu údajov a médií pracovného priestoru ${i?.workspace}. Súbor je už odstránený, predtým si ho však mohol niekto stiahnuť.`)
};

export const export_gone_subject = /** @type {(inputs: Export_Gone_SubjectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vznikol export priestoru ${i?.workspace}`)
};

export const export_gone_unexpected = /** @type {(inputs: Export_Gone_UnexpectedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Tento e-mail dostáva každý vlastník. Ak neviete, kto o export požiadal, pozrite si to tu: ${i?.url}`)
};

export const export_ready_body = /** @type {(inputs: Export_Ready_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kópia údajov a médií pracovného priestoru ${i?.workspace} je pripravená na stiahnutie.`)
};

export const export_ready_expiry = /** @type {(inputs: Export_Ready_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut súbor odstráni 3 dni po jeho vytvorení, prípadne skôr: keď bude hotový novší export alebo keď treba vymazať údaje, ktoré obsahuje. Stiahnuť ho môžu len vlastníci priestoru.`)
};

export const export_ready_open = /** @type {(inputs: Export_Ready_OpenInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Stiahnite si ju v Kronaute: ${i?.url}`)
};

export const export_ready_subject = /** @type {(inputs: Export_Ready_SubjectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Export priestoru ${i?.workspace} je pripravený`)
};

export const export_ready_unexpected = /** @type {(inputs: Export_Ready_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento e-mail dostáva každý vlastník. Ak neviete, kto o export požiadal, otvorte túto stránku: uvidíte tam jeho meno a súbor môžete odstrániť.`)
};

export const factor_added_notice_body = /** @type {(inputs: Factor_Added_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Na prihlásenie do Kronautu odteraz potrebujete aj kód z overovacej aplikácie. Na ostatných zariadeniach sme vás odhlásili.`)
};

export const factor_added_notice_expected = /** @type {(inputs: Factor_Added_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to boli vy, odložte si záložné kódy na bezpečné miesto. Budete ich potrebovať, ak stratíte telefón.`)
};

export const factor_added_notice_subject = /** @type {(inputs: Factor_Added_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K vášmu účtu Kronaut pribudla overovacia aplikácia`)
};

export const factor_added_notice_unexpected = /** @type {(inputs: Factor_Added_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to neboli vy, vaše prihlásenie má v rukách niekto iný. Hneď sa ozvite správcovi tohto Kronautu.`)
};

export const factor_cleared_notice_body = /** @type {(inputs: Factor_Cleared_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Správca tohto Kronautu zrušil všetky druhé kroky vášho prihlásenia (prístupové kľúče, overovaciu aplikáciu aj záložné kódy) a odhlásil vás zo všetkých zariadení. Na prihlásenie do účtu teraz stačí heslo.`)
};

export const factor_cleared_notice_expected = /** @type {(inputs: Factor_Cleared_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste o to požiadali, prihláste sa heslom.`)
};

export const factor_cleared_notice_subject = /** @type {(inputs: Factor_Cleared_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Druhý krok prihlásenia do Kronautu bol zrušený`)
};

export const factor_cleared_notice_unexpected = /** @type {(inputs: Factor_Cleared_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste o to nežiadali, hneď sa ozvite správcovi tohto Kronautu.`)
};

export const factor_removed_notice_body = /** @type {(inputs: Factor_Removed_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Overovacia aplikácia a záložné kódy boli z vášho účtu Kronaut odstránené. Na prihlásenie teraz stačí samotné heslo. Na ostatných zariadeniach sme vás odhlásili.`)
};

export const factor_removed_notice_expected = /** @type {(inputs: Factor_Removed_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to boli vy, nemusíte robiť nič.`)
};

export const factor_removed_notice_subject = /** @type {(inputs: Factor_Removed_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Z vášho účtu Kronaut zmizla overovacia aplikácia`)
};

export const factor_removed_notice_unexpected = /** @type {(inputs: Factor_Removed_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to neboli vy, hneď si zmeňte heslo a ozvite sa správcovi tohto Kronautu.`)
};

export const factor_replaced_notice_body = /** @type {(inputs: Factor_Replaced_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Overovacia aplikácia vášho účtu Kronaut bola vymenená. Stará aplikácia ani staré záložné kódy už nefungujú a na ostatných zariadeniach sme vás odhlásili.`)
};

export const factor_replaced_notice_expected = /** @type {(inputs: Factor_Replaced_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to boli vy, odložte si nové záložné kódy na bezpečné miesto.`)
};

export const factor_replaced_notice_subject = /** @type {(inputs: Factor_Replaced_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Overovacia aplikácia vo vašom účte Kronaut sa zmenila`)
};

export const factor_replaced_notice_unexpected = /** @type {(inputs: Factor_Replaced_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to neboli vy, vaše prihlásenie má v rukách niekto iný. Hneď sa ozvite správcovi tohto Kronautu.`)
};

export const first_passkey_notice_body = /** @type {(inputs: First_Passkey_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Váš účet Kronaut má odteraz prístupový kľúč. Prihlásite sa ním bez hesla a samotné heslo už účet neotvorí. Na ostatných zariadeniach sme vás odhlásili.`)
};

export const first_passkey_notice_expected = /** @type {(inputs: First_Passkey_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to boli vy, odložte si záložné kódy na bezpečné miesto. Budete ich potrebovať, ak stratíte zariadenie s kľúčom.`)
};

export const first_passkey_notice_unexpected = /** @type {(inputs: First_Passkey_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to neboli vy, vaše prihlásenie má v rukách niekto iný. Hneď sa ozvite správcovi tohto Kronautu.`)
};

export const first_password_again = /** @type {(inputs: First_Password_AgainInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak sa pred Kronautom zobrazí stránka, ktorá žiada prihlásenie alebo kód, najprv ju vyplňte a potom otvorte odkaz z tohto e-mailu znova.`)
};

export const first_password_body = /** @type {(inputs: First_Password_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V Kronaute, kde sa plánujú a zverejňujú príspevky na sociálne siete, pre vás niekto vytvoril účet.`)
};

export const first_password_expiry = /** @type {(inputs: First_Password_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz funguje raz a platí 3 dni. Ak už nefunguje, požiadajte o nový toho, kto tento Kronaut prevádzkuje.`)
};

export const first_password_open = /** @type {(inputs: First_Password_OpenInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Otvorte tento odkaz a zvoľte si heslo: ${i?.url}`)
};

export const first_password_private = /** @type {(inputs: First_Password_PrivateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento e-mail nepreposielajte: heslo si môže zvoliť každý, kto má odkaz. Ak ste ho nečakali, ignorujte ho.`)
};

export const first_password_subject = /** @type {(inputs: First_Password_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastavte si heslo do Kronautu`)
};

export const last_passkey_removed_notice_body = /** @type {(inputs: Last_Passkey_Removed_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Posledný prístupový kľúč a záložné kódy boli z vášho účtu Kronaut odstránené. Na prihlásenie teraz stačí samotné heslo. Na ostatných zariadeniach sme vás odhlásili.`)
};

export const last_passkey_removed_notice_expected = /** @type {(inputs: Last_Passkey_Removed_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to boli vy, vymažte kľúč aj v správcovi hesiel alebo na bezpečnostnom kľúči.`)
};

export const last_passkey_removed_notice_subject = /** @type {(inputs: Last_Passkey_Removed_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Z vášho účtu Kronaut zmizol posledný prístupový kľúč`)
};

export const last_passkey_removed_notice_unexpected = /** @type {(inputs: Last_Passkey_Removed_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to neboli vy, hneď si zmeňte heslo a ozvite sa správcovi tohto Kronautu.`)
};

export const meta_status_completed = /** @type {(inputs: Meta_Status_CompletedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Hotovo. Kronaut vymazal údaje z ${i?.count} kanála.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Hotovo. Kronaut vymazal údaje z ${i?.count} kanálov.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Hotovo. Kronaut vymazal údaje z ${i?.count} kanála.`);
	return /** @type {LocalizedString} */ (`Hotovo. Kronaut vymazal údaje z ${i?.count} kanálov.`)
};

export const meta_status_kept = /** @type {(inputs: Meta_Status_KeptInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevky vytvorené v Kronaute zostávajú, lebo patria pracovnému priestoru, v ktorom vznikli. Zostávajú aj identifikátory, ktoré účtu a jeho príspevkom pridelila Meta: Kronaut podľa nich spozná kanál, keď ho niekto znova pripojí, a doloží nimi, že príspevok vyšiel. Ak chcete odstrániť aj tieto údaje, obráťte sa na vlastníka pracovného priestoru alebo na prevádzkovateľa tohto Kronautu.`)
};

export const meta_status_none = /** @type {(inputs: Meta_Status_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut nenašiel žiadny kanál prepojený s týmto účtom Meta. Kanál pripojený pred zavedením tejto funkcie sa nedá priradiť: vlastník pracovného priestoru ho môže odpojiť alebo raz znova pripojiť.`)
};

export const meta_status_received = /** @type {(inputs: Meta_Status_ReceivedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut prijal vašu žiadosť a maže vaše údaje.`)
};

export const meta_status_unknown = /** @type {(inputs: Meta_Status_UnknownInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Neznámy potvrdzovací kód.`)
};

export const passkey_added_notice_body = /** @type {(inputs: Passkey_Added_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Do vášho účtu Kronaut sa odteraz dá prihlásiť novým prístupovým kľúčom, bez hesla.`)
};

export const passkey_added_notice_expected = /** @type {(inputs: Passkey_Added_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to boli vy, nemusíte robiť nič.`)
};

export const passkey_added_notice_subject = /** @type {(inputs: Passkey_Added_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K vášmu účtu Kronaut pribudol prístupový kľúč`)
};

export const passkey_added_notice_unexpected = /** @type {(inputs: Passkey_Added_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to neboli vy, do vášho účtu sa vie dostať niekto iný. Hneď sa ozvite správcovi tohto Kronautu.`)
};

export const passkey_removed_notice_body = /** @type {(inputs: Passkey_Removed_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jeden z prístupových kľúčov vášho účtu Kronaut už na prihlásenie nefunguje. Neplatia ani staré záložné kódy, nové vám Kronaut ukázal hneď po zmene. Na ostatných zariadeniach sme vás odhlásili.`)
};

export const passkey_removed_notice_expected = /** @type {(inputs: Passkey_Removed_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to boli vy, vymažte ho aj v správcovi hesiel alebo na bezpečnostnom kľúči.`)
};

export const passkey_removed_notice_subject = /** @type {(inputs: Passkey_Removed_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Z vášho účtu Kronaut zmizol prístupový kľúč`)
};

export const passkey_removed_notice_unexpected = /** @type {(inputs: Passkey_Removed_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to neboli vy, hneď si zmeňte heslo a ozvite sa správcovi tohto Kronautu.`)
};

export const password_notice_body = /** @type {(inputs: Password_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Heslo k vášmu účtu v Kronaute sa zmenilo a na ostatných zariadeniach ste boli odhlásení.`)
};

export const password_notice_expected = /** @type {(inputs: Password_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to boli vy, nemusíte robiť nič.`)
};

export const password_notice_subject = /** @type {(inputs: Password_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše heslo do Kronautu sa zmenilo`)
};

export const password_notice_unexpected = /** @type {(inputs: Password_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to neboli vy, hneď požiadajte prevádzkovateľa tohto Kronautu o odkaz na obnovenie hesla.`)
};

export const review_code_body = /** @type {(inputs: Review_Code_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Zadajte tento kód, ak chcete príspevky schváliť alebo zamietnuť: ${i?.code}`)
};

export const review_code_expiry = /** @type {(inputs: Review_Code_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kód platí 10 minút. Ak ste oň nežiadali, tento e-mail ignorujte.`)
};

export const review_code_subject = /** @type {(inputs: Review_Code_SubjectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Váš kód na kontrolu pre ${i?.workspace}`)
};

export const review_invite_body = /** @type {(inputs: Review_Invite_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Pracovný priestor ${i?.workspace} vás v Kronaute žiada o kontrolu príspevkov. Účet na to nepotrebujete.`)
};

export const review_invite_open = /** @type {(inputs: Review_Invite_OpenInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Otvoriť kontrolu: ${i?.url}`)
};

export const review_invite_private = /** @type {(inputs: Review_Invite_PrivateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento e-mail nikomu nepreposielajte: kto má odkaz, môže si tieto príspevky prečítať.`)
};

export const review_invite_subject = /** @type {(inputs: Review_Invite_SubjectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Príspevky z ${i?.workspace} čakajú na vašu kontrolu`)
};

export const setup_link_body = /** @type {(inputs: Setup_Link_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Požiadali ste o pridanie druhého kroku prihlásenia k svojmu účtu Kronaut: prístupového kľúča alebo overovacej aplikácie.`)
};

export const setup_link_expiry = /** @type {(inputs: Setup_Link_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz funguje raz a platí 15 minút.`)
};

export const setup_link_open = /** @type {(inputs: Setup_Link_OpenInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Otvorte tento odkaz a pokračujte zadaním hesla: ${i?.url}`)
};

export const setup_link_subject = /** @type {(inputs: Setup_Link_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastavte si druhý krok prihlásenia do Kronautu`)
};

export const setup_link_unexpected = /** @type {(inputs: Setup_Link_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste o to nežiadali, vo vašom účte je prihlásený niekto iný. Odkaz neotvárajte a zmeňte si heslo v nastaveniach účtu.`)
};

export const wrong_codes_notice_body = /** @type {(inputs: Wrong_Codes_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Niekto zadal správne heslo k vášmu účtu Kronaut a potom päťkrát za sebou nesprávny prihlasovací kód.`)
};

export const wrong_codes_notice_expected = /** @type {(inputs: Wrong_Codes_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to boli vy, nemusíte robiť nič. Skontrolujte, či má váš telefón správny čas.`)
};

export const wrong_codes_notice_subject = /** @type {(inputs: Wrong_Codes_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nesprávne prihlasovacie kódy k vášmu účtu Kronaut`)
};

export const wrong_codes_notice_unexpected = /** @type {(inputs: Wrong_Codes_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ak ste to neboli vy, niekto pozná vaše heslo. Hneď si ho zmeňte v nastaveniach účtu alebo požiadajte správcu tohto Kronautu o odkaz na nové heslo.`)
};
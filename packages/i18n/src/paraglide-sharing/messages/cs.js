/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} Erase_Reviewer_BackupsInputs */
/** @typedef {{}} Erase_Reviewer_ConfirmInputs */
/** @typedef {{}} Erase_Reviewer_DoneInputs */
/** @typedef {{ count: NonNullable<unknown> }} Erase_Reviewer_LinksInputs */
/** @typedef {{ count: NonNullable<unknown> }} Erase_Reviewer_MoreInputs */
/** @typedef {{}} Erase_Reviewer_New_LinkInputs */
/** @typedef {{}} Erase_Reviewer_No_TextInputs */
/** @typedef {{}} Erase_Reviewer_OpenInputs */
/** @typedef {{}} Erase_Reviewer_PasswordInputs */
/** @typedef {{ count: NonNullable<unknown> }} Erase_Reviewer_PostsInputs */
/** @typedef {{ who: NonNullable<unknown> }} Erase_Reviewer_TitleInputs */
/** @typedef {{}} Erase_Reviewer_TypedInputs */
/** @typedef {{}} Erase_Reviewer_VotesInputs */
/** @typedef {{}} Review_Links_ActiveInputs */
/** @typedef {{}} Review_Links_Can_CommentInputs */
/** @typedef {{}} Review_Links_Can_DecideInputs */
/** @typedef {{}} Review_Links_Can_Decide_OnlyInputs */
/** @typedef {{}} Review_Links_EmptyInputs */
/** @typedef {{ when: NonNullable<unknown> }} Review_Links_EndedInputs */
/** @typedef {{}} Review_Links_ErasedInputs */
/** @typedef {{}} Review_Links_ExpiredInputs */
/** @typedef {{}} Review_Links_IntroInputs */
/** @typedef {{}} Review_Links_KeepInputs */
/** @typedef {{ when: NonNullable<unknown> }} Review_Links_Last_OpenedInputs */
/** @typedef {{}} Review_Links_MoreInputs */
/** @typedef {{}} Review_Links_Never_OpenedInputs */
/** @typedef {{}} Review_Links_Not_AllowedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Review_Links_PostsInputs */
/** @typedef {{}} Review_Links_Read_OnlyInputs */
/** @typedef {{}} Review_Links_RevokeInputs */
/** @typedef {{}} Review_Links_Revoke_BodyInputs */
/** @typedef {{ who: NonNullable<unknown> }} Review_Links_Revoke_TitleInputs */
/** @typedef {{}} Review_Links_RevokedInputs */
/** @typedef {{ when: NonNullable<unknown> }} Review_Links_Revoked_AtInputs */
/** @typedef {{ who: NonNullable<unknown> }} Review_Links_Revoked_ToastInputs */
/** @typedef {{}} Review_Links_TitleInputs */
/** @typedef {{ when: NonNullable<unknown> }} Review_Links_UntilInputs */
import * as __paraglideRegistry from "../registry.js"


export const erase_reviewer_backups = /** @type {(inputs: Erase_Reviewer_BackupsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V zálohách serveru jméno a adresa zůstanou, dokud je nenahradí novější. Hotový export se hned ukončí a rozpracovaný se začne vytvářet znovu.`)
};

export const erase_reviewer_confirm = /** @type {(inputs: Erase_Reviewer_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vymazat`)
};

export const erase_reviewer_done = /** @type {(inputs: Erase_Reviewer_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Recenzent je vymazaný`)
};

export const erase_reviewer_links = /** @type {(inputs: Erase_Reviewer_LinksInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Odkaz k posouzení přestane fungovat. Jméno a adresa z něj zmizí, stejně jako z komentářů a rozhodnutí tohoto recenzenta. Nejde to vrátit.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Všechny ${i?.count} odkazy k posouzení pro tuto adresu přestanou fungovat. Jméno a adresa z nich zmizí, stejně jako z komentářů a rozhodnutí tohoto recenzenta. Nejde to vrátit.`);
	return /** @type {LocalizedString} */ (`Všech ${i?.count} odkazů k posouzení pro tuto adresu přestane fungovat. Jméno a adresa z nich zmizí, stejně jako z komentářů a rozhodnutí tohoto recenzenta. Nejde to vrátit.`)
};

export const erase_reviewer_more = /** @type {(inputs: Erase_Reviewer_MoreInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`a ještě ${i?.count}`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`a ještě ${i?.count}`);
	return /** @type {LocalizedString} */ (`a ještě ${i?.count}`)
};

export const erase_reviewer_new_link = /** @type {(inputs: Erase_Reviewer_New_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Někdo právě vytvořil pro tohoto recenzenta nový odkaz. Zkuste to znovu, ať se vymaže i ten.`)
};

export const erase_reviewer_no_text = /** @type {(inputs: Erase_Reviewer_No_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Příspěvek bez textu`)
};

export const erase_reviewer_open = /** @type {(inputs: Erase_Reviewer_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vymazat recenzenta`)
};

export const erase_reviewer_password = /** @type {(inputs: Erase_Reviewer_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K vymazání recenzenta je potřeba zadat heslo.`)
};

export const erase_reviewer_posts = /** @type {(inputs: Erase_Reviewer_PostsInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} naplánovaný příspěvek se přesto zveřejní na základě schválení od tohoto recenzenta. Pokud to nechcete, zrušte ho:`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} naplánované příspěvky se přesto zveřejní na základě schválení od tohoto recenzenta. Pokud to nechcete, zrušte je:`);
	return /** @type {LocalizedString} */ (`${i?.count} naplánovaných příspěvků se přesto zveřejní na základě schválení od tohoto recenzenta. Pokud to nechcete, zrušte je:`)
};

export const erase_reviewer_title = /** @type {(inputs: Erase_Reviewer_TitleInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vymazat ${i?.who}?`)
};

export const erase_reviewer_typed = /** @type {(inputs: Erase_Reviewer_TypedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Texty příspěvků a komentářů se neprohledávají, takže jméno napsané v nich zůstane. O svých odkazech rozhodují jiné pracovní prostory samy.`)
};

export const erase_reviewer_votes = /** @type {(inputs: Erase_Reviewer_VotesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jeho schválení otevřených žádostí se přestanou počítat. Dokončená schválení zůstanou, jen bez údaje, kdo je dal.`)
};

export const review_links_active = /** @type {(inputs: Review_Links_ActiveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Aktivní`)
};

export const review_links_can_comment = /** @type {(inputs: Review_Links_Can_CommentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Může komentovat`)
};

export const review_links_can_decide = /** @type {(inputs: Review_Links_Can_DecideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Může schvalovat a komentovat`)
};

export const review_links_can_decide_only = /** @type {(inputs: Review_Links_Can_Decide_OnlyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Může schvalovat`)
};

export const review_links_empty = /** @type {(inputs: Review_Links_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatím žádné odkazy k posouzení. Vyberte příspěvky v seznamu kalendáře a pošlete je k posouzení.`)
};

export const review_links_ended = /** @type {(inputs: Review_Links_EndedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Platnost skončila ${i?.when}`)
};

export const review_links_erased = /** @type {(inputs: Review_Links_ErasedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vymazaný recenzent`)
};

export const review_links_expired = /** @type {(inputs: Review_Links_ExpiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Platnost skončila`)
};

export const review_links_intro = /** @type {(inputs: Review_Links_IntroInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkazy, přes které si jeden člověk mimo pracovní prostor přečte příspěvky, komentuje je a, pokud jste to povolili, schvaluje. Vytvoříte je v seznamu kalendáře.`)
};

export const review_links_keep = /** @type {(inputs: Review_Links_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ponechat`)
};

export const review_links_last_opened = /** @type {(inputs: Review_Links_Last_OpenedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Naposledy otevřený ${i?.when}`)
};

export const review_links_more = /** @type {(inputs: Review_Links_MoreInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Načíst další`)
};

export const review_links_never_opened = /** @type {(inputs: Review_Links_Never_OpenedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatím neotevřený`)
};

export const review_links_not_allowed = /** @type {(inputs: Review_Links_Not_AllowedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše role nemůže vytvářet ani vidět odkazy k posouzení.`)
};

export const review_links_posts = /** @type {(inputs: Review_Links_PostsInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("cs", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} příspěvek`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} příspěvky`);
	return /** @type {LocalizedString} */ (`${i?.count} příspěvků`)
};

export const review_links_read_only = /** @type {(inputs: Review_Links_Read_OnlyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jen ke čtení`)
};

export const review_links_revoke = /** @type {(inputs: Review_Links_RevokeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušit`)
};

export const review_links_revoke_body = /** @type {(inputs: Review_Links_Revoke_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz hned přestane fungovat a schválení, která přes něj přišla k otevřeným žádostem, se přestanou počítat. Nejde to vrátit.`)
};

export const review_links_revoke_title = /** @type {(inputs: Review_Links_Revoke_TitleInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Zrušit odkaz pro ${i?.who}?`)
};

export const review_links_revoked = /** @type {(inputs: Review_Links_RevokedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušený`)
};

export const review_links_revoked_at = /** @type {(inputs: Review_Links_Revoked_AtInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Zrušený ${i?.when}`)
};

export const review_links_revoked_toast = /** @type {(inputs: Review_Links_Revoked_ToastInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Odkaz pro ${i?.who} je zrušený`)
};

export const review_links_title = /** @type {(inputs: Review_Links_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkazy k posouzení`)
};

export const review_links_until = /** @type {(inputs: Review_Links_UntilInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Platí do ${i?.when}`)
};
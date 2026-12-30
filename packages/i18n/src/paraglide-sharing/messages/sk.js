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
	return /** @type {LocalizedString} */ (`V zálohách servera meno a adresa ostanú, kým ich nenahradia novšie. Hotový export sa hneď ukončí a rozpracovaný sa začne vytvárať odznova.`)
};

export const erase_reviewer_confirm = /** @type {(inputs: Erase_Reviewer_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vymazať`)
};

export const erase_reviewer_done = /** @type {(inputs: Erase_Reviewer_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Recenzent je vymazaný`)
};

export const erase_reviewer_links = /** @type {(inputs: Erase_Reviewer_LinksInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Odkaz na posúdenie prestane fungovať. Meno a adresa z neho zmiznú, aj z komentárov a rozhodnutí tohto recenzenta. Nedá sa to vrátiť.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Všetky ${i?.count} odkazy na posúdenie pre túto adresu prestanú fungovať. Meno a adresa z nich zmiznú, aj z komentárov a rozhodnutí tohto recenzenta. Nedá sa to vrátiť.`);
	return /** @type {LocalizedString} */ (`Všetkých ${i?.count} odkazov na posúdenie pre túto adresu prestane fungovať. Meno a adresa z nich zmiznú, aj z komentárov a rozhodnutí tohto recenzenta. Nedá sa to vrátiť.`)
};

export const erase_reviewer_more = /** @type {(inputs: Erase_Reviewer_MoreInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`a ešte ${i?.count}`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`a ešte ${i?.count}`);
	return /** @type {LocalizedString} */ (`a ešte ${i?.count}`)
};

export const erase_reviewer_new_link = /** @type {(inputs: Erase_Reviewer_New_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Niekto práve vytvoril pre tohto recenzenta nový odkaz. Skúste to znova, aby sa vymazal aj ten.`)
};

export const erase_reviewer_no_text = /** @type {(inputs: Erase_Reviewer_No_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok bez textu`)
};

export const erase_reviewer_open = /** @type {(inputs: Erase_Reviewer_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vymazať recenzenta`)
};

export const erase_reviewer_password = /** @type {(inputs: Erase_Reviewer_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Na vymazanie recenzenta treba zadať heslo.`)
};

export const erase_reviewer_posts = /** @type {(inputs: Erase_Reviewer_PostsInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} naplánovaný príspevok sa aj tak zverejní na základe schválenia od tohto recenzenta. Ak to nechcete, zrušte ho:`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} naplánované príspevky sa aj tak zverejnia na základe schválenia od tohto recenzenta. Ak to nechcete, zrušte ich:`);
	return /** @type {LocalizedString} */ (`${i?.count} naplánovaných príspevkov sa aj tak zverejní na základe schválenia od tohto recenzenta. Ak to nechcete, zrušte ich:`)
};

export const erase_reviewer_title = /** @type {(inputs: Erase_Reviewer_TitleInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vymazať ${i?.who}?`)
};

export const erase_reviewer_typed = /** @type {(inputs: Erase_Reviewer_TypedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Texty príspevkov a komentárov sa neprehľadávajú, takže meno napísané v nich ostane. O svojich odkazoch rozhodujú iné pracovné priestory samy.`)
};

export const erase_reviewer_votes = /** @type {(inputs: Erase_Reviewer_VotesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jeho schválenia otvorených žiadostí sa prestanú počítať. Dokončené schválenia ostanú, len bez údaja, kto ich dal.`)
};

export const review_links_active = /** @type {(inputs: Review_Links_ActiveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Aktívny`)
};

export const review_links_can_comment = /** @type {(inputs: Review_Links_Can_CommentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Môže komentovať`)
};

export const review_links_can_decide = /** @type {(inputs: Review_Links_Can_DecideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Môže schvaľovať a komentovať`)
};

export const review_links_can_decide_only = /** @type {(inputs: Review_Links_Can_Decide_OnlyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Môže schvaľovať`)
};

export const review_links_empty = /** @type {(inputs: Review_Links_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatiaľ žiadne odkazy na posúdenie. Vyberte príspevky v zozname kalendára a pošlite ich na posúdenie.`)
};

export const review_links_ended = /** @type {(inputs: Review_Links_EndedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Platnosť skončila ${i?.when}`)
};

export const review_links_erased = /** @type {(inputs: Review_Links_ErasedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vymazaný recenzent`)
};

export const review_links_expired = /** @type {(inputs: Review_Links_ExpiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Platnosť skončila`)
};

export const review_links_intro = /** @type {(inputs: Review_Links_IntroInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkazy, cez ktoré si jeden človek mimo pracovného priestoru prečíta príspevky, komentuje ich a, ak ste to povolili, schvaľuje. Vytvoríte ich v zozname kalendára.`)
};

export const review_links_keep = /** @type {(inputs: Review_Links_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ponechať`)
};

export const review_links_last_opened = /** @type {(inputs: Review_Links_Last_OpenedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Naposledy otvorený ${i?.when}`)
};

export const review_links_more = /** @type {(inputs: Review_Links_MoreInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Načítať ďalšie`)
};

export const review_links_never_opened = /** @type {(inputs: Review_Links_Never_OpenedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatiaľ neotvorený`)
};

export const review_links_not_allowed = /** @type {(inputs: Review_Links_Not_AllowedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaša rola nemôže vytvárať ani vidieť odkazy na posúdenie.`)
};

export const review_links_posts = /** @type {(inputs: Review_Links_PostsInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} príspevok`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} príspevky`);
	return /** @type {LocalizedString} */ (`${i?.count} príspevkov`)
};

export const review_links_read_only = /** @type {(inputs: Review_Links_Read_OnlyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Iba na čítanie`)
};

export const review_links_revoke = /** @type {(inputs: Review_Links_RevokeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušiť`)
};

export const review_links_revoke_body = /** @type {(inputs: Review_Links_Revoke_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz hneď prestane fungovať a schválenia, ktoré cez neho prišli k otvoreným žiadostiam, sa prestanú počítať. Nedá sa to vrátiť.`)
};

export const review_links_revoke_title = /** @type {(inputs: Review_Links_Revoke_TitleInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Zrušiť odkaz pre ${i?.who}?`)
};

export const review_links_revoked = /** @type {(inputs: Review_Links_RevokedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušený`)
};

export const review_links_revoked_at = /** @type {(inputs: Review_Links_Revoked_AtInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Zrušený ${i?.when}`)
};

export const review_links_revoked_toast = /** @type {(inputs: Review_Links_Revoked_ToastInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Odkaz pre ${i?.who} je zrušený`)
};

export const review_links_title = /** @type {(inputs: Review_Links_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkazy na posúdenie`)
};

export const review_links_until = /** @type {(inputs: Review_Links_UntilInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Platí do ${i?.when}`)
};
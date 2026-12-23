/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{ workspace: NonNullable<unknown> }} Email_FooterInputs */
/** @typedef {{ url: NonNullable<unknown> }} Email_ManageInputs */
/** @typedef {{ url: NonNullable<unknown> }} Email_OpenInputs */
/** @typedef {{ excerpt: NonNullable<unknown> }} Email_PostInputs */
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
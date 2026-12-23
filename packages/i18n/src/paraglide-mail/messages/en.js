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
	return /** @type {LocalizedString} */ (`You're getting this email because you belong to the ${i?.workspace} workspace in Kronaut.`)
};

export const email_manage = /** @type {(inputs: Email_ManageInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Choose which emails you get: ${i?.url}`)
};

export const email_open = /** @type {(inputs: Email_OpenInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Open it in Kronaut: ${i?.url}`)
};

export const email_post = /** @type {(inputs: Email_PostInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Post: ${i?.excerpt}`)
};

export const password_notice_body = /** @type {(inputs: Password_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The password for your Kronaut account was changed, and your other sessions were signed out.`)
};

export const password_notice_expected = /** @type {(inputs: Password_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If you did this, you don't need to do anything.`)
};

export const password_notice_subject = /** @type {(inputs: Password_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your Kronaut password was changed`)
};

export const password_notice_unexpected = /** @type {(inputs: Password_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If it wasn't you, ask the person who runs this Kronaut for a password reset link right away.`)
};

export const review_code_body = /** @type {(inputs: Review_Code_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Enter this code to approve or reject posts: ${i?.code}`)
};

export const review_code_expiry = /** @type {(inputs: Review_Code_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The code works for 10 minutes. If you didn't ask for it, ignore this email.`)
};

export const review_code_subject = /** @type {(inputs: Review_Code_SubjectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Your code for the ${i?.workspace} review`)
};

export const review_invite_body = /** @type {(inputs: Review_Invite_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The ${i?.workspace} workspace asks you to review posts in Kronaut. You don't need an account.`)
};

export const review_invite_open = /** @type {(inputs: Review_Invite_OpenInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Open the review: ${i?.url}`)
};

export const review_invite_private = /** @type {(inputs: Review_Invite_PrivateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Don't forward this email: anyone with the link can read these posts.`)
};

export const review_invite_subject = /** @type {(inputs: Review_Invite_SubjectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Posts from ${i?.workspace} are waiting for your review`)
};
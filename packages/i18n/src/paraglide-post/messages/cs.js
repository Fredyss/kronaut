/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} Comments_Author_KeyInputs */
/** @typedef {{}} Comments_Author_MemberInputs */
/** @typedef {{ name: NonNullable<unknown> }} Comments_Author_ReviewerInputs */
/** @typedef {{}} Comments_Author_Reviewer_UnnamedInputs */
/** @typedef {{}} Comments_EmptyInputs */
/** @typedef {{}} Comments_FailedInputs */
/** @typedef {{}} Comments_ForbiddenInputs */
/** @typedef {{}} Comments_LabelInputs */
/** @typedef {{}} Comments_MoreInputs */
/** @typedef {{}} Comments_Not_SentInputs */
/** @typedef {{}} Comments_Parent_GoneInputs */
/** @typedef {{}} Comments_Post_GoneInputs */
/** @typedef {{}} Comments_ReplyInputs */
/** @typedef {{}} Comments_Reply_CancelInputs */
/** @typedef {{}} Comments_Reply_LabelInputs */
/** @typedef {{}} Comments_Reply_SubmitInputs */
/** @typedef {{}} Comments_SendingInputs */
/** @typedef {{}} Comments_SubmitInputs */
/** @typedef {{}} Comments_TitleInputs */
/** @typedef {{}} Comments_VerifiedInputs */
/** @typedef {{}} Item_First_CommentInputs */
/** @typedef {{ position: NonNullable<unknown> }} Item_ReplyInputs */


export const comments_author_key = /** @type {(inputs: Comments_Author_KeyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`API klíč`)
};

export const comments_author_member = /** @type {(inputs: Comments_Author_MemberInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Člen týmu`)
};

export const comments_author_reviewer = /** @type {(inputs: Comments_Author_ReviewerInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.name} (recenzent)`)
};

export const comments_author_reviewer_unnamed = /** @type {(inputs: Comments_Author_Reviewer_UnnamedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Recenzent`)
};

export const comments_empty = /** @type {(inputs: Comments_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatím bez komentářů.`)
};

export const comments_failed = /** @type {(inputs: Comments_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentáře se nepodařilo načíst.`)
};

export const comments_forbidden = /** @type {(inputs: Comments_ForbiddenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tady už nemůžete komentovat.`)
};

export const comments_label = /** @type {(inputs: Comments_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Přidat komentář`)
};

export const comments_more = /** @type {(inputs: Comments_MoreInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobrazit další komentáře`)
};

export const comments_not_sent = /** @type {(inputs: Comments_Not_SentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentář se neodeslal. Zkuste to znovu.`)
};

export const comments_parent_gone = /** @type {(inputs: Comments_Parent_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentář, na který odpovídáte, byl smazán. Pošlete text jako nový komentář.`)
};

export const comments_post_gone = /** @type {(inputs: Comments_Post_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento příspěvek byl smazán, proto se komentář neodeslal.`)
};

export const comments_reply = /** @type {(inputs: Comments_ReplyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odpovědět`)
};

export const comments_reply_cancel = /** @type {(inputs: Comments_Reply_CancelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušit`)
};

export const comments_reply_label = /** @type {(inputs: Comments_Reply_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše odpověď`)
};

export const comments_reply_submit = /** @type {(inputs: Comments_Reply_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odeslat odpověď`)
};

export const comments_sending = /** @type {(inputs: Comments_SendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odesíláme…`)
};

export const comments_submit = /** @type {(inputs: Comments_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odeslat komentář`)
};

export const comments_title = /** @type {(inputs: Comments_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentáře`)
};

export const comments_verified = /** @type {(inputs: Comments_VerifiedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`E-mail potvrzen`)
};

export const item_first_comment = /** @type {(inputs: Item_First_CommentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`První komentář`)
};

export const item_reply = /** @type {(inputs: Item_ReplyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Odpověď ${i?.position}`)
};
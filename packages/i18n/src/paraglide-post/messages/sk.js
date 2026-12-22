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
	return /** @type {LocalizedString} */ (`API kľúč`)
};

export const comments_author_member = /** @type {(inputs: Comments_Author_MemberInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Člen tímu`)
};

export const comments_author_reviewer = /** @type {(inputs: Comments_Author_ReviewerInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.name} (recenzent)`)
};

export const comments_author_reviewer_unnamed = /** @type {(inputs: Comments_Author_Reviewer_UnnamedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Recenzent`)
};

export const comments_empty = /** @type {(inputs: Comments_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatiaľ bez komentárov.`)
};

export const comments_failed = /** @type {(inputs: Comments_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentáre sa nepodarilo načítať.`)
};

export const comments_forbidden = /** @type {(inputs: Comments_ForbiddenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tu už nemôžete komentovať.`)
};

export const comments_label = /** @type {(inputs: Comments_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pridať komentár`)
};

export const comments_more = /** @type {(inputs: Comments_MoreInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobraziť ďalšie komentáre`)
};

export const comments_not_sent = /** @type {(inputs: Comments_Not_SentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentár sa neodoslal. Skúste to znova.`)
};

export const comments_parent_gone = /** @type {(inputs: Comments_Parent_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentár, na ktorý odpovedáte, bol zmazaný. Pošlite text ako nový komentár.`)
};

export const comments_post_gone = /** @type {(inputs: Comments_Post_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento príspevok bol zmazaný, preto sa komentár neodoslal.`)
};

export const comments_reply = /** @type {(inputs: Comments_ReplyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odpovedať`)
};

export const comments_reply_cancel = /** @type {(inputs: Comments_Reply_CancelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušiť`)
};

export const comments_reply_label = /** @type {(inputs: Comments_Reply_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaša odpoveď`)
};

export const comments_reply_submit = /** @type {(inputs: Comments_Reply_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odoslať odpoveď`)
};

export const comments_sending = /** @type {(inputs: Comments_SendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odosielame…`)
};

export const comments_submit = /** @type {(inputs: Comments_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odoslať komentár`)
};

export const comments_title = /** @type {(inputs: Comments_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentáre`)
};

export const comments_verified = /** @type {(inputs: Comments_VerifiedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`E-mail potvrdený`)
};

export const item_first_comment = /** @type {(inputs: Item_First_CommentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Prvý komentár`)
};

export const item_reply = /** @type {(inputs: Item_ReplyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Odpoveď ${i?.position}`)
};
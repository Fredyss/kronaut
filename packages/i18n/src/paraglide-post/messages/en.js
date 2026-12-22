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
	return /** @type {LocalizedString} */ (`API key`)
};

export const comments_author_member = /** @type {(inputs: Comments_Author_MemberInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Team member`)
};

export const comments_author_reviewer = /** @type {(inputs: Comments_Author_ReviewerInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.name} (reviewer)`)
};

export const comments_author_reviewer_unnamed = /** @type {(inputs: Comments_Author_Reviewer_UnnamedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Reviewer`)
};

export const comments_empty = /** @type {(inputs: Comments_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No comments yet.`)
};

export const comments_failed = /** @type {(inputs: Comments_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The comments couldn't be loaded.`)
};

export const comments_forbidden = /** @type {(inputs: Comments_ForbiddenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You can no longer comment here.`)
};

export const comments_label = /** @type {(inputs: Comments_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Add a comment`)
};

export const comments_more = /** @type {(inputs: Comments_MoreInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Show more comments`)
};

export const comments_not_sent = /** @type {(inputs: Comments_Not_SentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your comment wasn't sent. Try again.`)
};

export const comments_parent_gone = /** @type {(inputs: Comments_Parent_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The comment you're answering was deleted. Send your text as a new comment instead.`)
};

export const comments_post_gone = /** @type {(inputs: Comments_Post_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This post was deleted, so your comment wasn't sent.`)
};

export const comments_reply = /** @type {(inputs: Comments_ReplyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Reply`)
};

export const comments_reply_cancel = /** @type {(inputs: Comments_Reply_CancelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cancel`)
};

export const comments_reply_label = /** @type {(inputs: Comments_Reply_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your reply`)
};

export const comments_reply_submit = /** @type {(inputs: Comments_Reply_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Send reply`)
};

export const comments_sending = /** @type {(inputs: Comments_SendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sending…`)
};

export const comments_submit = /** @type {(inputs: Comments_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Send comment`)
};

export const comments_title = /** @type {(inputs: Comments_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Comments`)
};

export const comments_verified = /** @type {(inputs: Comments_VerifiedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Email confirmed`)
};

export const item_first_comment = /** @type {(inputs: Item_First_CommentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`First comment`)
};

export const item_reply = /** @type {(inputs: Item_ReplyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Reply ${i?.position}`)
};
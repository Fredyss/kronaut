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
	return /** @type {LocalizedString} */ (`Backups of the server keep the name and address until they rotate out. A finished export ends now, and one being made starts over.`)
};

export const erase_reviewer_confirm = /** @type {(inputs: Erase_Reviewer_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Erase reviewer`)
};

export const erase_reviewer_done = /** @type {(inputs: Erase_Reviewer_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The reviewer is erased`)
};

export const erase_reviewer_links = /** @type {(inputs: Erase_Reviewer_LinksInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Their review link stops working. Their name and address are removed from it, and from their comments and decisions. You can't undo this.`);
	return /** @type {LocalizedString} */ (`All ${i?.count} review links to this address stop working. The name and address are removed from them, and from this reviewer's comments and decisions. You can't undo this.`)
};

export const erase_reviewer_more = /** @type {(inputs: Erase_Reviewer_MoreInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`and ${i?.count} more`);
	return /** @type {LocalizedString} */ (`and ${i?.count} more`)
};

export const erase_reviewer_new_link = /** @type {(inputs: Erase_Reviewer_New_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Someone just made a new link for this reviewer. Try again to erase it too.`)
};

export const erase_reviewer_no_text = /** @type {(inputs: Erase_Reviewer_No_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Post without text`)
};

export const erase_reviewer_open = /** @type {(inputs: Erase_Reviewer_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Erase this reviewer`)
};

export const erase_reviewer_password = /** @type {(inputs: Erase_Reviewer_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Erasing a reviewer needs your password.`)
};

export const erase_reviewer_posts = /** @type {(inputs: Erase_Reviewer_PostsInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} scheduled post still goes out on an approval from this reviewer. Cancel it if you don't want that:`);
	return /** @type {LocalizedString} */ (`${i?.count} scheduled posts still go out on an approval from this reviewer. Cancel them if you don't want that:`)
};

export const erase_reviewer_title = /** @type {(inputs: Erase_Reviewer_TitleInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Erase ${i?.who}?`)
};

export const erase_reviewer_typed = /** @type {(inputs: Erase_Reviewer_TypedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`What people wrote in posts and comments isn't searched, so a name in there stays. Other workspaces decide about their own links.`)
};

export const erase_reviewer_votes = /** @type {(inputs: Erase_Reviewer_VotesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Their approvals on open requests stop counting. Finished approvals stay, without saying who gave them.`)
};

export const review_links_active = /** @type {(inputs: Review_Links_ActiveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Active`)
};

export const review_links_can_comment = /** @type {(inputs: Review_Links_Can_CommentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Can comment`)
};

export const review_links_can_decide = /** @type {(inputs: Review_Links_Can_DecideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Can approve and comment`)
};

export const review_links_can_decide_only = /** @type {(inputs: Review_Links_Can_Decide_OnlyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Can approve`)
};

export const review_links_empty = /** @type {(inputs: Review_Links_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No review links yet. Select posts in the calendar's list view and share them for review.`)
};

export const review_links_ended = /** @type {(inputs: Review_Links_EndedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Ended ${i?.when}`)
};

export const review_links_erased = /** @type {(inputs: Review_Links_ErasedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Erased reviewer`)
};

export const review_links_expired = /** @type {(inputs: Review_Links_ExpiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Expired`)
};

export const review_links_intro = /** @type {(inputs: Review_Links_IntroInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Links that let one person outside the workspace read posts, comment and, if you allowed it, approve. Make one from the calendar's list view.`)
};

export const review_links_keep = /** @type {(inputs: Review_Links_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Keep`)
};

export const review_links_last_opened = /** @type {(inputs: Review_Links_Last_OpenedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Last opened ${i?.when}`)
};

export const review_links_more = /** @type {(inputs: Review_Links_MoreInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Load more`)
};

export const review_links_never_opened = /** @type {(inputs: Review_Links_Never_OpenedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Not opened yet`)
};

export const review_links_not_allowed = /** @type {(inputs: Review_Links_Not_AllowedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your role can't make or see review links.`)
};

export const review_links_posts = /** @type {(inputs: Review_Links_PostsInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} post`);
	return /** @type {LocalizedString} */ (`${i?.count} posts`)
};

export const review_links_read_only = /** @type {(inputs: Review_Links_Read_OnlyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Read only`)
};

export const review_links_revoke = /** @type {(inputs: Review_Links_RevokeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Revoke`)
};

export const review_links_revoke_body = /** @type {(inputs: Review_Links_Revoke_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`It stops working at once, and any approval given through it on an open request stops counting. You can't undo this.`)
};

export const review_links_revoke_title = /** @type {(inputs: Review_Links_Revoke_TitleInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Revoke the link for ${i?.who}?`)
};

export const review_links_revoked = /** @type {(inputs: Review_Links_RevokedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Revoked`)
};

export const review_links_revoked_at = /** @type {(inputs: Review_Links_Revoked_AtInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Revoked ${i?.when}`)
};

export const review_links_revoked_toast = /** @type {(inputs: Review_Links_Revoked_ToastInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The link for ${i?.who} is revoked`)
};

export const review_links_title = /** @type {(inputs: Review_Links_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Review links`)
};

export const review_links_until = /** @type {(inputs: Review_Links_UntilInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Works until ${i?.when}`)
};
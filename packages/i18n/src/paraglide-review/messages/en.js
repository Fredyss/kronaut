/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{ text: NonNullable<unknown> }} Review_Alt_TextInputs */
/** @typedef {{}} Review_Approval_TitleInputs */
/** @typedef {{}} Review_ApproveInputs */
/** @typedef {{}} Review_Closed_BodyInputs */
/** @typedef {{}} Review_Closed_TitleInputs */
/** @typedef {{}} Review_Code_FailedInputs */
/** @typedef {{}} Review_Code_LabelInputs */
/** @typedef {{}} Review_Code_NoneInputs */
/** @typedef {{}} Review_Code_SentInputs */
/** @typedef {{}} Review_Code_UnavailableInputs */
/** @typedef {{}} Review_Code_WaitInputs */
/** @typedef {{}} Review_Code_WrongInputs */
/** @typedef {{}} Review_Comment_FailedInputs */
/** @typedef {{}} Review_Comment_LabelInputs */
/** @typedef {{}} Review_Comment_MissingInputs */
/** @typedef {{}} Review_Comment_Not_AllowedInputs */
/** @typedef {{}} Review_Comment_Not_In_SetInputs */
/** @typedef {{}} Review_Comment_Parent_GoneInputs */
/** @typedef {{}} Review_Comment_SendingInputs */
/** @typedef {{}} Review_Comment_SubmitInputs */
/** @typedef {{}} Review_Comment_TeamInputs */
/** @typedef {{}} Review_Comment_Too_ManyInputs */
/** @typedef {{}} Review_Comment_VerifiedInputs */
/** @typedef {{}} Review_Comments_EmptyInputs */
/** @typedef {{}} Review_Comments_FailedInputs */
/** @typedef {{}} Review_Comments_MoreInputs */
/** @typedef {{}} Review_Comments_TitleInputs */
/** @typedef {{}} Review_Creator_RequestedInputs */
/** @typedef {{}} Review_Creator_VotedInputs */
/** @typedef {{}} Review_Decide_ClosedInputs */
/** @typedef {{}} Review_Decide_Code_ExpiredInputs */
/** @typedef {{}} Review_Decide_ConsentInputs */
/** @typedef {{}} Review_Decide_FailedInputs */
/** @typedef {{}} Review_Decide_LockedInputs */
/** @typedef {{}} Review_Decide_RefusedInputs */
/** @typedef {{}} Review_Decided_ApproveInputs */
/** @typedef {{}} Review_Decided_RejectInputs */
/** @typedef {{}} Review_Decided_Request_ChangesInputs */
/** @typedef {{}} Review_DecidingInputs */
/** @typedef {{ time: NonNullable<unknown> }} Review_DelayInputs */
/** @typedef {{}} Review_EmptyInputs */
/** @typedef {{}} Review_First_CommentInputs */
/** @typedef {{ name: NonNullable<unknown>, date: NonNullable<unknown> }} Review_GreetingInputs */
/** @typedef {{}} Review_Image_UnavailableInputs */
/** @typedef {{ date: NonNullable<unknown> }} Review_IntroInputs */
/** @typedef {{}} Review_LanguageInputs */
/** @typedef {{}} Review_Load_FailedInputs */
/** @typedef {{}} Review_LockedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Review_May_MoveInputs */
/** @typedef {{}} Review_Needs_ConsentInputs */
/** @typedef {{}} Review_No_TextInputs */
/** @typedef {{}} Review_No_Time_BoundInputs */
/** @typedef {{}} Review_Note_TitleInputs */
/** @typedef {{}} Review_Open_FailedInputs */
/** @typedef {{}} Review_OpeningInputs */
/** @typedef {{}} Review_Outside_ApprovalInputs */
/** @typedef {{}} Review_Policy_OffInputs */
/** @typedef {{ count: NonNullable<unknown> }} Review_Post_CountInputs */
/** @typedef {{}} Review_Refresh_FailedInputs */
/** @typedef {{}} Review_RejectInputs */
/** @typedef {{}} Review_ReplyInputs */
/** @typedef {{}} Review_Request_ChangesInputs */
/** @typedef {{}} Review_RetryInputs */
/** @typedef {{ time: NonNullable<unknown>, zone: NonNullable<unknown> }} Review_ScheduledInputs */
/** @typedef {{}} Review_Send_CodeInputs */
/** @typedef {{}} Review_Sending_CodeInputs */
/** @typedef {{}} Review_TitleInputs */
/** @typedef {{}} Review_UnscheduledInputs */
/** @typedef {{}} Review_Unseen_SettingsInputs */
/** @typedef {{ time: NonNullable<unknown> }} Review_Verified_UntilInputs */
/** @typedef {{}} Review_VerifyInputs */
/** @typedef {{}} Review_Verify_BodyInputs */
/** @typedef {{}} Review_Verify_TitleInputs */
/** @typedef {{}} Review_Verify_To_DecideInputs */
/** @typedef {{}} Review_VerifyingInputs */
/** @typedef {{}} Review_VideoInputs */
/** @typedef {{}} Review_Video_UnavailableInputs */
import * as __paraglideRegistry from "../registry.js"


export const review_alt_text = /** @type {(inputs: Review_Alt_TextInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Text for people who can't see it: ${i?.text}`)
};

export const review_approval_title = /** @type {(inputs: Review_Approval_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Approval`)
};

export const review_approve = /** @type {(inputs: Review_ApproveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Approve`)
};

export const review_closed_body = /** @type {(inputs: Review_Closed_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Open the link from your message again. If that doesn't help, it may have expired or been revoked, so ask the person who sent it to you for a new one.`)
};

export const review_closed_title = /** @type {(inputs: Review_Closed_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This review link doesn't work`)
};

export const review_code_failed = /** @type {(inputs: Review_Code_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`That didn't work. Try again.`)
};

export const review_code_label = /** @type {(inputs: Review_Code_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Code from the email`)
};

export const review_code_none = /** @type {(inputs: Review_Code_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This code has expired or was sent to another device. Ask for a new one.`)
};

export const review_code_sent = /** @type {(inputs: Review_Code_SentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`We've sent you a code. It works for 10 minutes.`)
};

export const review_code_unavailable = /** @type {(inputs: Review_Code_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The code couldn't be sent. Try again later.`)
};

export const review_code_wait = /** @type {(inputs: Review_Code_WaitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A code was just sent. Wait a minute before asking for another.`)
};

export const review_code_wrong = /** @type {(inputs: Review_Code_WrongInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`That code is wrong. After five wrong codes, this link can no longer approve or reject.`)
};

export const review_comment_failed = /** @type {(inputs: Review_Comment_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your comment wasn't sent. Try again.`)
};

export const review_comment_label = /** @type {(inputs: Review_Comment_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Add a comment`)
};

export const review_comment_missing = /** @type {(inputs: Review_Comment_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This post no longer exists, so your comment wasn't sent.`)
};

export const review_comment_not_allowed = /** @type {(inputs: Review_Comment_Not_AllowedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This link doesn't allow comments.`)
};

export const review_comment_not_in_set = /** @type {(inputs: Review_Comment_Not_In_SetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This post is no longer part of this link, so it can't be commented on.`)
};

export const review_comment_parent_gone = /** @type {(inputs: Review_Comment_Parent_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The comment you answered was deleted, so your reply wasn't sent.`)
};

export const review_comment_sending = /** @type {(inputs: Review_Comment_SendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sending…`)
};

export const review_comment_submit = /** @type {(inputs: Review_Comment_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Send comment`)
};

export const review_comment_team = /** @type {(inputs: Review_Comment_TeamInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Team`)
};

export const review_comment_too_many = /** @type {(inputs: Review_Comment_Too_ManyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Too many comments through this link. Try again later.`)
};

export const review_comment_verified = /** @type {(inputs: Review_Comment_VerifiedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Email confirmed`)
};

export const review_comments_empty = /** @type {(inputs: Review_Comments_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No comments yet.`)
};

export const review_comments_failed = /** @type {(inputs: Review_Comments_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The comments couldn't be loaded.`)
};

export const review_comments_more = /** @type {(inputs: Review_Comments_MoreInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Show more comments`)
};

export const review_comments_title = /** @type {(inputs: Review_Comments_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Comments`)
};

export const review_creator_requested = /** @type {(inputs: Review_Creator_RequestedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your approval wouldn't count here: the person who sent you this link, or their agent, asked for the approval. Someone else on the team has to approve. You can still ask for changes or reject.`)
};

export const review_creator_voted = /** @type {(inputs: Review_Creator_VotedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your approval won't add a vote: the person who sent you this link has already approved this post.`)
};

export const review_decide_closed = /** @type {(inputs: Review_Decide_ClosedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This request is already closed or decided.`)
};

export const review_decide_code_expired = /** @type {(inputs: Review_Decide_Code_ExpiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your email confirmation has expired. Confirm your email again, then decide.`)
};

export const review_decide_consent = /** @type {(inputs: Review_Decide_ConsentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This post can't be approved here: a team member has to confirm its settings in the app. You can still ask for changes or comment.`)
};

export const review_decide_failed = /** @type {(inputs: Review_Decide_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your decision wasn't saved. Try again.`)
};

export const review_decide_locked = /** @type {(inputs: Review_Decide_LockedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This link can no longer approve or reject.`)
};

export const review_decide_refused = /** @type {(inputs: Review_Decide_RefusedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your decision wasn't saved: this link can no longer decide this request.`)
};

export const review_decided_approve = /** @type {(inputs: Review_Decided_ApproveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You approved this post.`)
};

export const review_decided_reject = /** @type {(inputs: Review_Decided_RejectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You rejected this post.`)
};

export const review_decided_request_changes = /** @type {(inputs: Review_Decided_Request_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You asked for changes to this post.`)
};

export const review_deciding = /** @type {(inputs: Review_DecidingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Saving…`)
};

export const review_delay = /** @type {(inputs: Review_DelayInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.time} after the part before`)
};

export const review_empty = /** @type {(inputs: Review_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`There are no posts left to review in this link.`)
};

export const review_first_comment = /** @type {(inputs: Review_First_CommentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`First comment`)
};

export const review_greeting = /** @type {(inputs: Review_GreetingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Hello ${i?.name}, these posts are shared with you until ${i?.date}.`)
};

export const review_image_unavailable = /** @type {(inputs: Review_Image_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This image can't be shown here.`)
};

export const review_intro = /** @type {(inputs: Review_IntroInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`These posts are shared with you until ${i?.date}.`)
};

export const review_language = /** @type {(inputs: Review_LanguageInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Language`)
};

export const review_load_failed = /** @type {(inputs: Review_Load_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The posts couldn't be loaded.`)
};

export const review_locked = /** @type {(inputs: Review_LockedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Too many wrong codes: this link can no longer approve or reject. You can still read and comment.`)
};

export const review_may_move = /** @type {(inputs: Review_May_MoveInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`The team may move it by up to ${i?.count} minute without asking again.`);
	return /** @type {LocalizedString} */ (`The team may move it by up to ${i?.count} minutes without asking again.`)
};

export const review_needs_consent = /** @type {(inputs: Review_Needs_ConsentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This post goes to a network where a team member has to confirm the settings in the app, so it can't be approved here. You can still comment.`)
};

export const review_no_text = /** @type {(inputs: Review_No_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No text`)
};

export const review_no_time_bound = /** @type {(inputs: Review_No_Time_BoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This request sets no publishing time. The team picks one after the approval.`)
};

export const review_note_title = /** @type {(inputs: Review_Note_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Note from the requester`)
};

export const review_open_failed = /** @type {(inputs: Review_Open_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The link couldn't be opened right now. Check your connection and try again.`)
};

export const review_opening = /** @type {(inputs: Review_OpeningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Opening your review link…`)
};

export const review_outside_approval = /** @type {(inputs: Review_Outside_ApprovalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This channel isn't part of this approval.`)
};

export const review_policy_off = /** @type {(inputs: Review_Policy_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This post can't be approved or rejected through this link. Ask the person who sent it to you.`)
};

export const review_post_count = /** @type {(inputs: Review_Post_CountInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} post`);
	return /** @type {LocalizedString} */ (`${i?.count} posts`)
};

export const review_refresh_failed = /** @type {(inputs: Review_Refresh_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This page couldn't be refreshed, so it may be out of date.`)
};

export const review_reject = /** @type {(inputs: Review_RejectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Reject`)
};

export const review_reply = /** @type {(inputs: Review_ReplyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Reply`)
};

export const review_request_changes = /** @type {(inputs: Review_Request_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ask for changes`)
};

export const review_retry = /** @type {(inputs: Review_RetryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Try again`)
};

export const review_scheduled = /** @type {(inputs: Review_ScheduledInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Scheduled for ${i?.time}, ${i?.zone}`)
};

export const review_send_code = /** @type {(inputs: Review_Send_CodeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Email me a code`)
};

export const review_sending_code = /** @type {(inputs: Review_Sending_CodeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sending…`)
};

export const review_title = /** @type {(inputs: Review_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Posts for your review`)
};

export const review_unscheduled = /** @type {(inputs: Review_UnscheduledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Not scheduled yet`)
};

export const review_unseen_settings = /** @type {(inputs: Review_Unseen_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your approval also covers network settings, such as a title, that this page doesn't show. Ask the person who sent you this link about them.`)
};

export const review_verified_until = /** @type {(inputs: Review_Verified_UntilInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Confirmed. You can approve or reject until ${i?.time}.`)
};

export const review_verify = /** @type {(inputs: Review_VerifyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Confirm`)
};

export const review_verify_body = /** @type {(inputs: Review_Verify_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`To approve or reject, we email a 6-digit code to the address this link was sent to. One code lets you decide for 12 hours.`)
};

export const review_verify_title = /** @type {(inputs: Review_Verify_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Confirm it's you`)
};

export const review_verify_to_decide = /** @type {(inputs: Review_Verify_To_DecideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Confirm your email above to approve or reject.`)
};

export const review_verifying = /** @type {(inputs: Review_VerifyingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Confirming…`)
};

export const review_video = /** @type {(inputs: Review_VideoInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video`)
};

export const review_video_unavailable = /** @type {(inputs: Review_Video_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This video can't be played here.`)
};
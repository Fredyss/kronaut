/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} Approval_ApproveInputs */
/** @typedef {{}} Approval_Changed_AfterInputs */
/** @typedef {{}} Approval_Changes_RequestedInputs */
/** @typedef {{}} Approval_Error_ClosedInputs */
/** @typedef {{}} Approval_Not_ApproverInputs */
/** @typedef {{ approved: NonNullable<unknown>, count: NonNullable<unknown> }} Approval_ProgressInputs */
/** @typedef {{}} Approval_RejectInputs */
/** @typedef {{}} Approval_Request_AgainInputs */
/** @typedef {{}} Approval_Request_ChangesInputs */
/** @typedef {{ when: NonNullable<unknown> }} Approval_Requested_By_KeyInputs */
/** @typedef {{ when: NonNullable<unknown> }} Approval_Requested_By_MemberInputs */
/** @typedef {{ when: NonNullable<unknown> }} Approval_Requested_By_YouInputs */
/** @typedef {{}} Approval_SelfInputs */
/** @typedef {{}} Approval_State_ApprovedInputs */
/** @typedef {{}} Approval_State_OpenInputs */
/** @typedef {{}} Approval_State_RejectedInputs */
/** @typedef {{}} Approval_State_RevokedInputs */
/** @typedef {{}} Approval_State_VoidedInputs */
/** @typedef {{}} Approval_State_WithdrawnInputs */
/** @typedef {{}} Approval_TitleInputs */
/** @typedef {{ count: NonNullable<unknown> }} Approval_ToleranceInputs */
/** @typedef {{}} Approval_Void_ContentInputs */
/** @typedef {{}} Approval_Void_DestinationsInputs */
/** @typedef {{}} Approval_Void_PolicyInputs */
/** @typedef {{}} Approval_Void_Post_DeletedInputs */
/** @typedef {{}} Approval_Void_ScheduleInputs */
/** @typedef {{}} Approval_WithdrawInputs */
/** @typedef {{}} Changes_HintInputs */
/** @typedef {{}} Changes_LabelInputs */
/** @typedef {{}} Changes_Note_FailedInputs */
/** @typedef {{}} Channel_CancelInputs */
/** @typedef {{}} Channel_Cancel_BodyInputs */
/** @typedef {{}} Channel_Cancel_TitleInputs */
/** @typedef {{}} Checks_ConnectedInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Checks_DisconnectedInputs */
/** @typedef {{}} Checks_FailedInputs */
/** @typedef {{ channel: NonNullable<unknown>, issue: NonNullable<unknown> }} Checks_IssueInputs */
/** @typedef {{}} Checks_PassedInputs */
/** @typedef {{}} Checks_TitleInputs */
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
/** @typedef {{ parts: NonNullable<unknown> }} Content_BelowInputs */
/** @typedef {{}} Content_EmptyInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Content_LabelInputs */
/** @typedef {{}} Cover_Result_Not_SetInputs */
/** @typedef {{}} Cover_Result_OverInputs */
/** @typedef {{}} Cover_Result_SetInputs */
/** @typedef {{}} Cover_Result_StopInputs */
/** @typedef {{}} Cover_Result_Stop_BodyInputs */
/** @typedef {{}} Cover_Result_Stop_KeepInputs */
/** @typedef {{}} Cover_Result_Stop_TitleInputs */
/** @typedef {{}} Cover_Result_StoppedInputs */
/** @typedef {{}} Cover_Result_Stopped_UnclearInputs */
/** @typedef {{}} Cover_Result_StoppingInputs */
/** @typedef {{}} Cover_Result_TitleInputs */
/** @typedef {{}} Cover_Result_UnclearInputs */
/** @typedef {{ when: NonNullable<unknown> }} Cover_Result_WaitingInputs */
/** @typedef {{}} Cover_Result_Waits_AppInputs */
/** @typedef {{}} Cover_Result_Waits_ChannelInputs */
/** @typedef {{}} Cover_Result_Waits_NetworkInputs */
/** @typedef {{}} Cover_Result_Waits_ProcessingInputs */
/** @typedef {{}} Cover_Result_Waits_QuotaInputs */
/** @typedef {{}} Cover_Result_Waits_UnclearInputs */
/** @typedef {{ text: NonNullable<unknown> }} Decided_ApproveInputs */
/** @typedef {{ text: NonNullable<unknown> }} Decided_ChangesInputs */
/** @typedef {{ count: NonNullable<unknown> }} Decided_MoreInputs */
/** @typedef {{}} Decided_OpenInputs */
/** @typedef {{}} Decided_Pick_TimeInputs */
/** @typedef {{ text: NonNullable<unknown> }} Decided_RejectInputs */
/** @typedef {{}} Decided_SeriesInputs */
/** @typedef {{}} Decided_UnscheduledInputs */
/** @typedef {{}} Decided_WaitsInputs */
/** @typedef {{}} Decision_LabelInputs */
/** @typedef {{}} Decision_RefreshingInputs */
/** @typedef {{}} Evergreen_CopiesInputs */
/** @typedef {{ channel: NonNullable<unknown>, when: NonNullable<unknown> }} Evergreen_CopyInputs */
/** @typedef {{}} Evergreen_LabelInputs */
/** @typedef {{}} Evergreen_Media_ClearedInputs */
/** @typedef {{ reason: NonNullable<unknown> }} Evergreen_ReasonInputs */
/** @typedef {{}} Fact_AudienceInputs */
/** @typedef {{}} Fact_BoardInputs */
/** @typedef {{}} Fact_Channel_DefaultInputs */
/** @typedef {{ seconds: NonNullable<unknown> }} Fact_CoverInputs */
/** @typedef {{}} Fact_KidsInputs */
/** @typedef {{}} Fact_LinkInputs */
/** @typedef {{}} Fact_MissingInputs */
/** @typedef {{}} Fact_Not_KidsInputs */
/** @typedef {{}} Fact_PingInputs */
/** @typedef {{}} Fact_PrivateInputs */
/** @typedef {{}} Fact_PublicInputs */
/** @typedef {{}} Fact_SilentInputs */
/** @typedef {{}} Fact_TitleInputs */
/** @typedef {{}} Fact_UnlistedInputs */
/** @typedef {{}} Fact_VisibilityInputs */
/** @typedef {{}} Fact_Youtube_TagsInputs */
/** @typedef {{ time: NonNullable<unknown> }} Item_DelayInputs */
/** @typedef {{}} Item_First_CommentInputs */
/** @typedef {{ position: NonNullable<unknown> }} Item_ReplyInputs */
/** @typedef {{ text: NonNullable<unknown> }} Media_AltInputs */
/** @typedef {{ name: NonNullable<unknown> }} Media_Download_NamedInputs */
/** @typedef {{ position: NonNullable<unknown> }} Media_FileInputs */
/** @typedef {{ position: NonNullable<unknown> }} Media_ImageInputs */
/** @typedef {{}} Media_No_AltInputs */
/** @typedef {{}} Media_UnavailableInputs */
/** @typedef {{}} Media_UnplayableInputs */
/** @typedef {{ position: NonNullable<unknown> }} Media_VideoInputs */
/** @typedef {{ count: NonNullable<unknown> }} Media_VideosInputs */
/** @typedef {{}} Networks_LabelInputs */
/** @typedef {{}} Networks_OwnInputs */
/** @typedef {{}} Note_From_KeyInputs */
/** @typedef {{}} Note_From_MemberInputs */
/** @typedef {{}} Note_From_YouInputs */
/** @typedef {{}} Post_Copy_LinkInputs */
/** @typedef {{}} Post_CustomizedInputs */
/** @typedef {{}} Post_Link_CopiedInputs */
/** @typedef {{}} Post_Link_Copy_FailedInputs */
/** @typedef {{ when: NonNullable<unknown> }} Post_Published_AtInputs */
/** @typedef {{}} Post_Schedule_AsapInputs */
/** @typedef {{ when: NonNullable<unknown> }} Post_Schedule_AtInputs */
/** @typedef {{ when: NonNullable<unknown>, tz: NonNullable<unknown> }} Post_Schedule_At_TzInputs */
/** @typedef {{}} Post_Schedule_NoneInputs */
/** @typedef {{ kind: NonNullable<unknown> }} Post_Short_Link_FailedInputs */
/** @typedef {{}} Post_Short_Link_PendingInputs */
/** @typedef {{}} Post_Short_Links_TitleInputs */
/** @typedef {{ text: NonNullable<unknown> }} Post_SignatureInputs */
/** @typedef {{}} Queue_All_DoneInputs */
/** @typedef {{}} Queue_EmptyInputs */
/** @typedef {{}} Queue_FailedInputs */
/** @typedef {{}} Queue_TitleInputs */
/** @typedef {{}} Queue_TruncatedInputs */
/** @typedef {{}} Rest_CancelInputs */
/** @typedef {{}} Rest_Cancel_BodyInputs */
/** @typedef {{}} Rest_Cancel_KeepInputs */
/** @typedef {{}} Rest_Cancel_TitleInputs */
/** @typedef {{ when: NonNullable<unknown> }} Rest_NextInputs */
/** @typedef {{ when: NonNullable<unknown>, tz: NonNullable<unknown> }} Series_NextInputs */
/** @typedef {{}} Series_ResumeInputs */
/** @typedef {{ state: NonNullable<unknown> }} Series_StateInputs */
/** @typedef {{}} Series_StopInputs */
/** @typedef {{}} Series_Stop_BodyInputs */
/** @typedef {{ count: NonNullable<unknown>, value: NonNullable<unknown> }} Short_Link_ClicksInputs */
/** @typedef {{}} Short_Link_Clicks_UnreadInputs */
/** @typedef {{}} Video_PauseInputs */
/** @typedef {{}} Video_PlayInputs */
/** @typedef {{}} Video_PositionInputs */
/** @typedef {{}} Video_Sound_OffInputs */
/** @typedef {{}} Video_Sound_OnInputs */
import * as __paraglideRegistry from "../registry.js"


export const approval_approve = /** @type {(inputs: Approval_ApproveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Approve`)
};

export const approval_changed_after = /** @type {(inputs: Approval_Changed_AfterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This post changed after it was approved: request approval again.`)
};

export const approval_changes_requested = /** @type {(inputs: Approval_Changes_RequestedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Changes requested`)
};

export const approval_error_closed = /** @type {(inputs: Approval_Error_ClosedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This request was already decided. The latest state is shown.`)
};

export const approval_not_approver = /** @type {(inputs: Approval_Not_ApproverInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You can't decide approvals in this workspace.`)
};

export const approval_progress = /** @type {(inputs: Approval_ProgressInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.approved} of ${i?.count} approval`);
	return /** @type {LocalizedString} */ (`${i?.approved} of ${i?.count} approvals`)
};

export const approval_reject = /** @type {(inputs: Approval_RejectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Reject`)
};

export const approval_request_again = /** @type {(inputs: Approval_Request_AgainInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Request approval again`)
};

export const approval_request_changes = /** @type {(inputs: Approval_Request_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ask for changes`)
};

export const approval_requested_by_key = /** @type {(inputs: Approval_Requested_By_KeyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Requested by an API key on ${i?.when}`)
};

export const approval_requested_by_member = /** @type {(inputs: Approval_Requested_By_MemberInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Requested by another member on ${i?.when}`)
};

export const approval_requested_by_you = /** @type {(inputs: Approval_Requested_By_YouInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Requested by you on ${i?.when}`)
};

export const approval_self = /** @type {(inputs: Approval_SelfInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You can't decide your own approval request.`)
};

export const approval_state_approved = /** @type {(inputs: Approval_State_ApprovedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Approved`)
};

export const approval_state_open = /** @type {(inputs: Approval_State_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Waiting for approval`)
};

export const approval_state_rejected = /** @type {(inputs: Approval_State_RejectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Rejected`)
};

export const approval_state_revoked = /** @type {(inputs: Approval_State_RevokedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Revoked`)
};

export const approval_state_voided = /** @type {(inputs: Approval_State_VoidedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No longer valid`)
};

export const approval_state_withdrawn = /** @type {(inputs: Approval_State_WithdrawnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Withdrawn`)
};

export const approval_title = /** @type {(inputs: Approval_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Approval`)
};

export const approval_tolerance = /** @type {(inputs: Approval_ToleranceInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`± ${i?.count} minute`);
	return /** @type {LocalizedString} */ (`± ${i?.count} minutes`)
};

export const approval_void_content = /** @type {(inputs: Approval_Void_ContentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The content changed after the request.`)
};

export const approval_void_destinations = /** @type {(inputs: Approval_Void_DestinationsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The channels changed after the request.`)
};

export const approval_void_policy = /** @type {(inputs: Approval_Void_PolicyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The approval rules changed.`)
};

export const approval_void_post_deleted = /** @type {(inputs: Approval_Void_Post_DeletedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The post was deleted.`)
};

export const approval_void_schedule = /** @type {(inputs: Approval_Void_ScheduleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The time changed after the request.`)
};

export const approval_withdraw = /** @type {(inputs: Approval_WithdrawInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Withdraw`)
};

export const changes_hint = /** @type {(inputs: Changes_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your note is added to the comments under this post. People with a review link to the post can read it too.`)
};

export const changes_label = /** @type {(inputs: Changes_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`What should change? (optional)`)
};

export const changes_note_failed = /** @type {(inputs: Changes_Note_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your note wasn't saved, so nothing was decided. Try again.`)
};

export const channel_cancel = /** @type {(inputs: Channel_CancelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cancel this channel`)
};

export const channel_cancel_body = /** @type {(inputs: Channel_Cancel_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The post won't go out on this channel. Other channels stay as they are.`)
};

export const channel_cancel_title = /** @type {(inputs: Channel_Cancel_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cancel this channel?`)
};

export const checks_connected = /** @type {(inputs: Checks_ConnectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Channels are connected`)
};

export const checks_disconnected = /** @type {(inputs: Checks_DisconnectedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel} has to be reconnected`)
};

export const checks_failed = /** @type {(inputs: Checks_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The content couldn't be checked. Read it carefully.`)
};

export const checks_issue = /** @type {(inputs: Checks_IssueInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.issue}`)
};

export const checks_passed = /** @type {(inputs: Checks_PassedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text, media and settings fit every network`)
};

export const checks_title = /** @type {(inputs: Checks_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Checked`)
};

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

export const content_below = /** @type {(inputs: Content_BelowInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Further down: ${i?.parts}`)
};

export const content_empty = /** @type {(inputs: Content_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No text`)
};

export const content_label = /** @type {(inputs: Content_LabelInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`What goes out on ${i?.channel}`)
};

export const cover_result_not_set = /** @type {(inputs: Cover_Result_Not_SetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The cover isn't set.`)
};

export const cover_result_over = /** @type {(inputs: Cover_Result_OverInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The time for setting the cover is over. The result isn't recorded yet.`)
};

export const cover_result_set = /** @type {(inputs: Cover_Result_SetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The cover is set.`)
};

export const cover_result_stop = /** @type {(inputs: Cover_Result_StopInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stop setting the cover`)
};

export const cover_result_stop_body = /** @type {(inputs: Cover_Result_Stop_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Do this when you have set a picture on the network yourself, so that Kronaut doesn't replace it. The video stays live. You can't start it again.`)
};

export const cover_result_stop_keep = /** @type {(inputs: Cover_Result_Stop_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Keep trying`)
};

export const cover_result_stop_title = /** @type {(inputs: Cover_Result_Stop_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stop setting the cover?`)
};

export const cover_result_stopped = /** @type {(inputs: Cover_Result_StoppedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut no longer sets the cover.`)
};

export const cover_result_stopped_unclear = /** @type {(inputs: Cover_Result_Stopped_UnclearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut no longer sets the cover. One answer was unclear, so it may be set already.`)
};

export const cover_result_stopping = /** @type {(inputs: Cover_Result_StoppingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut stops after the try that is under way.`)
};

export const cover_result_title = /** @type {(inputs: Cover_Result_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cover`)
};

export const cover_result_unclear = /** @type {(inputs: Cover_Result_UnclearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The cover may be missing. Please look at the video.`)
};

export const cover_result_waiting = /** @type {(inputs: Cover_Result_WaitingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kronaut sets the cover once the video is ready. It tries until ${i?.when}.`)
};

export const cover_result_waits_app = /** @type {(inputs: Cover_Result_Waits_AppInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Last try: the network app isn't working. An administrator can check it.`)
};

export const cover_result_waits_channel = /** @type {(inputs: Cover_Result_Waits_ChannelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Last try: the channel needs to be connected again.`)
};

export const cover_result_waits_network = /** @type {(inputs: Cover_Result_Waits_NetworkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Last try: the network couldn't take the picture.`)
};

export const cover_result_waits_processing = /** @type {(inputs: Cover_Result_Waits_ProcessingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Last try: the network is still processing the video.`)
};

export const cover_result_waits_quota = /** @type {(inputs: Cover_Result_Waits_QuotaInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Last try: the network's limit was used up.`)
};

export const cover_result_waits_unclear = /** @type {(inputs: Cover_Result_Waits_UnclearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Last try: the answer was unclear, so Kronaut sends the same picture again.`)
};

export const decided_approve = /** @type {(inputs: Decided_ApproveInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`You approved “${i?.text}”.`)
};

export const decided_changes = /** @type {(inputs: Decided_ChangesInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`You asked for changes to “${i?.text}”.`)
};

export const decided_more = /** @type {(inputs: Decided_MoreInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} more approved post isn't scheduled yet`);
	return /** @type {LocalizedString} */ (`${i?.count} more approved posts aren't scheduled yet`)
};

export const decided_open = /** @type {(inputs: Decided_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Show it`)
};

export const decided_pick_time = /** @type {(inputs: Decided_Pick_TimeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pick a time`)
};

export const decided_reject = /** @type {(inputs: Decided_RejectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`You rejected “${i?.text}”.`)
};

export const decided_series = /** @type {(inputs: Decided_SeriesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Its series schedules it within a few minutes, unless the series is paused or stopped.`)
};

export const decided_unscheduled = /** @type {(inputs: Decided_UnscheduledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`It isn't scheduled yet.`)
};

export const decided_waits = /** @type {(inputs: Decided_WaitsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`It still needs another approval.`)
};

export const decision_label = /** @type {(inputs: Decision_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your decision`)
};

export const decision_refreshing = /** @type {(inputs: Decision_RefreshingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This post has changed. Loading its latest version…`)
};

export const evergreen_copies = /** @type {(inputs: Evergreen_CopiesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Recent copies`)
};

export const evergreen_copy = /** @type {(inputs: Evergreen_CopyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}, ${i?.when}`)
};

export const evergreen_label = /** @type {(inputs: Evergreen_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Evergreen`)
};

export const evergreen_media_cleared = /** @type {(inputs: Evergreen_Media_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The video of this post was deleted after publishing. Duplicate the post and add the video again in the copy. If it's the same file, it comes back here too.`)
};

export const evergreen_reason = /** @type {(inputs: Evergreen_ReasonInputs) => LocalizedString} */ (i) => {
	if (i?.reason === "owner_lost") return /** @type {LocalizedString} */ (`Removed: its owner can no longer schedule posts.`);
	return /** @type {LocalizedString} */ (`Removed: a copy couldn't be created.`)
};

export const fact_audience = /** @type {(inputs: Fact_AudienceInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Audience`)
};

export const fact_board = /** @type {(inputs: Fact_BoardInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Board`)
};

export const fact_channel_default = /** @type {(inputs: Fact_Channel_DefaultInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Channel default`)
};

export const fact_cover = /** @type {(inputs: Fact_CoverInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Cover taken at ${i?.seconds} s`)
};

export const fact_kids = /** @type {(inputs: Fact_KidsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Made for kids`)
};

export const fact_link = /** @type {(inputs: Fact_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Link`)
};

export const fact_missing = /** @type {(inputs: Fact_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Not set`)
};

export const fact_not_kids = /** @type {(inputs: Fact_Not_KidsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Not made for kids`)
};

export const fact_ping = /** @type {(inputs: Fact_PingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`@everyone and @here notify people`)
};

export const fact_private = /** @type {(inputs: Fact_PrivateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Private`)
};

export const fact_public = /** @type {(inputs: Fact_PublicInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Public`)
};

export const fact_silent = /** @type {(inputs: Fact_SilentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sent without notifications`)
};

export const fact_title = /** @type {(inputs: Fact_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Title`)
};

export const fact_unlisted = /** @type {(inputs: Fact_UnlistedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Unlisted`)
};

export const fact_visibility = /** @type {(inputs: Fact_VisibilityInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Visibility`)
};

export const fact_youtube_tags = /** @type {(inputs: Fact_Youtube_TagsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`YouTube tags`)
};

export const item_delay = /** @type {(inputs: Item_DelayInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.time} after the part before`)
};

export const item_first_comment = /** @type {(inputs: Item_First_CommentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`First comment`)
};

export const item_reply = /** @type {(inputs: Item_ReplyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Reply ${i?.position}`)
};

export const media_alt = /** @type {(inputs: Media_AltInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Alt text: ${i?.text}`)
};

export const media_download_named = /** @type {(inputs: Media_Download_NamedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Download: ${i?.name}`)
};

export const media_file = /** @type {(inputs: Media_FileInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`File ${i?.position}`)
};

export const media_image = /** @type {(inputs: Media_ImageInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Image ${i?.position}`)
};

export const media_no_alt = /** @type {(inputs: Media_No_AltInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No alt text`)
};

export const media_unavailable = /** @type {(inputs: Media_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This file can't be shown. Don't rely on this preview.`)
};

export const media_unplayable = /** @type {(inputs: Media_UnplayableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This video can't be played here. You see only a picture from it.`)
};

export const media_video = /** @type {(inputs: Media_VideoInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Video ${i?.position}`)
};

export const media_videos = /** @type {(inputs: Media_VideosInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} video`);
	return /** @type {LocalizedString} */ (`${i?.count} videos`)
};

export const networks_label = /** @type {(inputs: Networks_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Shown as on`)
};

export const networks_own = /** @type {(inputs: Networks_OwnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`own version`)
};

export const note_from_key = /** @type {(inputs: Note_From_KeyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Note from the agent`)
};

export const note_from_member = /** @type {(inputs: Note_From_MemberInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Note from the requester`)
};

export const note_from_you = /** @type {(inputs: Note_From_YouInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your note`)
};

export const post_copy_link = /** @type {(inputs: Post_Copy_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Copy link`)
};

export const post_customized = /** @type {(inputs: Post_CustomizedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text customized for this channel`)
};

export const post_link_copied = /** @type {(inputs: Post_Link_CopiedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Link copied.`)
};

export const post_link_copy_failed = /** @type {(inputs: Post_Link_Copy_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Couldn't copy the link.`)
};

export const post_published_at = /** @type {(inputs: Post_Published_AtInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Published ${i?.when}`)
};

export const post_schedule_asap = /** @type {(inputs: Post_Schedule_AsapInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`As soon as possible`)
};

export const post_schedule_at = /** @type {(inputs: Post_Schedule_AtInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Scheduled for ${i?.when}`)
};

export const post_schedule_at_tz = /** @type {(inputs: Post_Schedule_At_TzInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Scheduled for ${i?.when} (${i?.tz})`)
};

export const post_schedule_none = /** @type {(inputs: Post_Schedule_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Not scheduled`)
};

export const post_short_link_failed = /** @type {(inputs: Post_Short_Link_FailedInputs) => LocalizedString} */ (i) => {
	if (i?.kind === "unauthorized") return /** @type {LocalizedString} */ (`Not shortened: the shortener refused the API key.`);
	if (i?.kind === "refused") return /** @type {LocalizedString} */ (`Not shortened: the shortener refused this link.`);
	if (i?.kind === "rate_limited") return /** @type {LocalizedString} */ (`Not shortened: the shortener got too many requests.`);
	if (i?.kind === "unavailable") return /** @type {LocalizedString} */ (`Not shortened: the shortener couldn't be reached.`);
	if (i?.kind === "timed_out") return /** @type {LocalizedString} */ (`Not shortened: the shortener took too long to answer.`);
	if (i?.kind === "url_blocked") return /** @type {LocalizedString} */ (`Not shortened: the shortener's address isn't allowed.`);
	if (i?.kind === "conflict") return /** @type {LocalizedString} */ (`Not shortened: the shortener already has a different link under this ID.`);
	if (i?.kind === "invalid_response") return /** @type {LocalizedString} */ (`Not shortened: the shortener's answer couldn't be read.`);
	return /** @type {LocalizedString} */ (`Not shortened.`)
};

export const post_short_link_pending = /** @type {(inputs: Post_Short_Link_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Will be shortened when published`)
};

export const post_short_links_title = /** @type {(inputs: Post_Short_Links_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Short links`)
};

export const post_signature = /** @type {(inputs: Post_SignatureInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Signature: ${i?.text}`)
};

export const queue_all_done = /** @type {(inputs: Queue_All_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nothing else waits for approval.`)
};

export const queue_empty = /** @type {(inputs: Queue_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nothing waits for approval here.`)
};

export const queue_failed = /** @type {(inputs: Queue_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The other requests couldn't be loaded.`)
};

export const queue_title = /** @type {(inputs: Queue_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`To approve`)
};

export const queue_truncated = /** @type {(inputs: Queue_TruncatedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This list is full. More posts wait for approval than it shows.`)
};

export const rest_cancel = /** @type {(inputs: Rest_CancelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cancel the rest`)
};

export const rest_cancel_body = /** @type {(inputs: Rest_Cancel_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The live post stays. Replies and the first comment that haven't gone out yet won't be sent.`)
};

export const rest_cancel_keep = /** @type {(inputs: Rest_Cancel_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Keep it`)
};

export const rest_cancel_title = /** @type {(inputs: Rest_Cancel_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cancel what is still to be sent?`)
};

export const rest_next = /** @type {(inputs: Rest_NextInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Next part ${i?.when}`)
};

export const series_next = /** @type {(inputs: Series_NextInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Next: ${i?.when} (${i?.tz})`)
};

export const series_resume = /** @type {(inputs: Series_ResumeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Resume series`)
};

export const series_state = /** @type {(inputs: Series_StateInputs) => LocalizedString} */ (i) => {
	if (i?.state === "paused") return /** @type {LocalizedString} */ (`Paused: its owner can no longer schedule posts.`);
	if (i?.state === "ended") return /** @type {LocalizedString} */ (`The series has ended.`);
	if (i?.state === "failed") return /** @type {LocalizedString} */ (`Paused: a post couldn't be scheduled.`);
	return /** @type {LocalizedString} */ (`The series was stopped.`)
};

export const series_stop = /** @type {(inputs: Series_StopInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stop series`)
};

export const series_stop_body = /** @type {(inputs: Series_Stop_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stop this series? Posts already created stay as they are.`)
};

export const short_link_clicks = /** @type {(inputs: Short_Link_ClicksInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.value} click`);
	return /** @type {LocalizedString} */ (`${i?.value} clicks`)
};

export const short_link_clicks_unread = /** @type {(inputs: Short_Link_Clicks_UnreadInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Clicks not counted yet`)
};

export const video_pause = /** @type {(inputs: Video_PauseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pause video`)
};

export const video_play = /** @type {(inputs: Video_PlayInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Play video`)
};

export const video_position = /** @type {(inputs: Video_PositionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Position in the video`)
};

export const video_sound_off = /** @type {(inputs: Video_Sound_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Turn sound off`)
};

export const video_sound_on = /** @type {(inputs: Video_Sound_OnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Turn sound on`)
};
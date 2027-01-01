import { getLocale, experimentalStaticLocale } from "../runtime.js"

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
import * as __en from "./en.js"
import * as __sk from "./sk.js"
import * as __cs from "./cs.js"
/**
* | output |
* | --- |
* | "Approve" |
*
* @param {Approval_ApproveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_approve = /** @type {((inputs?: Approval_ApproveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_ApproveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_approve(inputs)
	if (locale === "cs") return __cs.approval_approve(inputs)
	return __en.approval_approve(inputs)
});
/**
* | output |
* | --- |
* | "This post changed after it was approved: request approval again." |
*
* @param {Approval_Changed_AfterInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_changed_after = /** @type {((inputs?: Approval_Changed_AfterInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_Changed_AfterInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_changed_after(inputs)
	if (locale === "cs") return __cs.approval_changed_after(inputs)
	return __en.approval_changed_after(inputs)
});
/**
* | output |
* | --- |
* | "Changes requested" |
*
* @param {Approval_Changes_RequestedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_changes_requested = /** @type {((inputs?: Approval_Changes_RequestedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_Changes_RequestedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_changes_requested(inputs)
	if (locale === "cs") return __cs.approval_changes_requested(inputs)
	return __en.approval_changes_requested(inputs)
});
/**
* | output |
* | --- |
* | "This request was already decided. The latest state is shown." |
*
* @param {Approval_Error_ClosedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_error_closed = /** @type {((inputs?: Approval_Error_ClosedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_Error_ClosedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_error_closed(inputs)
	if (locale === "cs") return __cs.approval_error_closed(inputs)
	return __en.approval_error_closed(inputs)
});
/**
* | output |
* | --- |
* | "You can't decide approvals in this workspace." |
*
* @param {Approval_Not_ApproverInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_not_approver = /** @type {((inputs?: Approval_Not_ApproverInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_Not_ApproverInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_not_approver(inputs)
	if (locale === "cs") return __cs.approval_not_approver(inputs)
	return __en.approval_not_approver(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{approved} of {count} approval" |
* | * | "{approved} of {count} approvals" |
*
* @param {Approval_ProgressInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_progress = /** @type {((inputs: Approval_ProgressInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_ProgressInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_progress(inputs)
	if (locale === "cs") return __cs.approval_progress(inputs)
	return __en.approval_progress(inputs)
});
/**
* | output |
* | --- |
* | "Reject" |
*
* @param {Approval_RejectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_reject = /** @type {((inputs?: Approval_RejectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_RejectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_reject(inputs)
	if (locale === "cs") return __cs.approval_reject(inputs)
	return __en.approval_reject(inputs)
});
/**
* | output |
* | --- |
* | "Request approval again" |
*
* @param {Approval_Request_AgainInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_request_again = /** @type {((inputs?: Approval_Request_AgainInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_Request_AgainInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_request_again(inputs)
	if (locale === "cs") return __cs.approval_request_again(inputs)
	return __en.approval_request_again(inputs)
});
/**
* | output |
* | --- |
* | "Ask for changes" |
*
* @param {Approval_Request_ChangesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_request_changes = /** @type {((inputs?: Approval_Request_ChangesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_Request_ChangesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_request_changes(inputs)
	if (locale === "cs") return __cs.approval_request_changes(inputs)
	return __en.approval_request_changes(inputs)
});
/**
* | output |
* | --- |
* | "Requested by an API key on {when}" |
*
* @param {Approval_Requested_By_KeyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_requested_by_key = /** @type {((inputs: Approval_Requested_By_KeyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_Requested_By_KeyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_requested_by_key(inputs)
	if (locale === "cs") return __cs.approval_requested_by_key(inputs)
	return __en.approval_requested_by_key(inputs)
});
/**
* | output |
* | --- |
* | "Requested by another member on {when}" |
*
* @param {Approval_Requested_By_MemberInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_requested_by_member = /** @type {((inputs: Approval_Requested_By_MemberInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_Requested_By_MemberInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_requested_by_member(inputs)
	if (locale === "cs") return __cs.approval_requested_by_member(inputs)
	return __en.approval_requested_by_member(inputs)
});
/**
* | output |
* | --- |
* | "Requested by you on {when}" |
*
* @param {Approval_Requested_By_YouInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_requested_by_you = /** @type {((inputs: Approval_Requested_By_YouInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_Requested_By_YouInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_requested_by_you(inputs)
	if (locale === "cs") return __cs.approval_requested_by_you(inputs)
	return __en.approval_requested_by_you(inputs)
});
/**
* | output |
* | --- |
* | "You can't decide your own approval request." |
*
* @param {Approval_SelfInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_self = /** @type {((inputs?: Approval_SelfInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_SelfInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_self(inputs)
	if (locale === "cs") return __cs.approval_self(inputs)
	return __en.approval_self(inputs)
});
/**
* | output |
* | --- |
* | "Approved" |
*
* @param {Approval_State_ApprovedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_state_approved = /** @type {((inputs?: Approval_State_ApprovedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_State_ApprovedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_state_approved(inputs)
	if (locale === "cs") return __cs.approval_state_approved(inputs)
	return __en.approval_state_approved(inputs)
});
/**
* | output |
* | --- |
* | "Waiting for approval" |
*
* @param {Approval_State_OpenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_state_open = /** @type {((inputs?: Approval_State_OpenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_State_OpenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_state_open(inputs)
	if (locale === "cs") return __cs.approval_state_open(inputs)
	return __en.approval_state_open(inputs)
});
/**
* | output |
* | --- |
* | "Rejected" |
*
* @param {Approval_State_RejectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_state_rejected = /** @type {((inputs?: Approval_State_RejectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_State_RejectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_state_rejected(inputs)
	if (locale === "cs") return __cs.approval_state_rejected(inputs)
	return __en.approval_state_rejected(inputs)
});
/**
* | output |
* | --- |
* | "Revoked" |
*
* @param {Approval_State_RevokedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_state_revoked = /** @type {((inputs?: Approval_State_RevokedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_State_RevokedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_state_revoked(inputs)
	if (locale === "cs") return __cs.approval_state_revoked(inputs)
	return __en.approval_state_revoked(inputs)
});
/**
* | output |
* | --- |
* | "No longer valid" |
*
* @param {Approval_State_VoidedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_state_voided = /** @type {((inputs?: Approval_State_VoidedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_State_VoidedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_state_voided(inputs)
	if (locale === "cs") return __cs.approval_state_voided(inputs)
	return __en.approval_state_voided(inputs)
});
/**
* | output |
* | --- |
* | "Withdrawn" |
*
* @param {Approval_State_WithdrawnInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_state_withdrawn = /** @type {((inputs?: Approval_State_WithdrawnInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_State_WithdrawnInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_state_withdrawn(inputs)
	if (locale === "cs") return __cs.approval_state_withdrawn(inputs)
	return __en.approval_state_withdrawn(inputs)
});
/**
* | output |
* | --- |
* | "Approval" |
*
* @param {Approval_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_title = /** @type {((inputs?: Approval_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_title(inputs)
	if (locale === "cs") return __cs.approval_title(inputs)
	return __en.approval_title(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "± {count} minute" |
* | * | "± {count} minutes" |
*
* @param {Approval_ToleranceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_tolerance = /** @type {((inputs: Approval_ToleranceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_ToleranceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_tolerance(inputs)
	if (locale === "cs") return __cs.approval_tolerance(inputs)
	return __en.approval_tolerance(inputs)
});
/**
* | output |
* | --- |
* | "The content changed after the request." |
*
* @param {Approval_Void_ContentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_void_content = /** @type {((inputs?: Approval_Void_ContentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_Void_ContentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_void_content(inputs)
	if (locale === "cs") return __cs.approval_void_content(inputs)
	return __en.approval_void_content(inputs)
});
/**
* | output |
* | --- |
* | "The channels changed after the request." |
*
* @param {Approval_Void_DestinationsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_void_destinations = /** @type {((inputs?: Approval_Void_DestinationsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_Void_DestinationsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_void_destinations(inputs)
	if (locale === "cs") return __cs.approval_void_destinations(inputs)
	return __en.approval_void_destinations(inputs)
});
/**
* | output |
* | --- |
* | "The approval rules changed." |
*
* @param {Approval_Void_PolicyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_void_policy = /** @type {((inputs?: Approval_Void_PolicyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_Void_PolicyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_void_policy(inputs)
	if (locale === "cs") return __cs.approval_void_policy(inputs)
	return __en.approval_void_policy(inputs)
});
/**
* | output |
* | --- |
* | "The post was deleted." |
*
* @param {Approval_Void_Post_DeletedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_void_post_deleted = /** @type {((inputs?: Approval_Void_Post_DeletedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_Void_Post_DeletedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_void_post_deleted(inputs)
	if (locale === "cs") return __cs.approval_void_post_deleted(inputs)
	return __en.approval_void_post_deleted(inputs)
});
/**
* | output |
* | --- |
* | "The time changed after the request." |
*
* @param {Approval_Void_ScheduleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_void_schedule = /** @type {((inputs?: Approval_Void_ScheduleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_Void_ScheduleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_void_schedule(inputs)
	if (locale === "cs") return __cs.approval_void_schedule(inputs)
	return __en.approval_void_schedule(inputs)
});
/**
* | output |
* | --- |
* | "Withdraw" |
*
* @param {Approval_WithdrawInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const approval_withdraw = /** @type {((inputs?: Approval_WithdrawInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Approval_WithdrawInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.approval_withdraw(inputs)
	if (locale === "cs") return __cs.approval_withdraw(inputs)
	return __en.approval_withdraw(inputs)
});
/**
* | output |
* | --- |
* | "Your note is added to the comments under this post. People with a review link to the post can read it too." |
*
* @param {Changes_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const changes_hint = /** @type {((inputs?: Changes_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Changes_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.changes_hint(inputs)
	if (locale === "cs") return __cs.changes_hint(inputs)
	return __en.changes_hint(inputs)
});
/**
* | output |
* | --- |
* | "What should change? (optional)" |
*
* @param {Changes_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const changes_label = /** @type {((inputs?: Changes_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Changes_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.changes_label(inputs)
	if (locale === "cs") return __cs.changes_label(inputs)
	return __en.changes_label(inputs)
});
/**
* | output |
* | --- |
* | "Your note wasn't saved, so nothing was decided. Try again." |
*
* @param {Changes_Note_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const changes_note_failed = /** @type {((inputs?: Changes_Note_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Changes_Note_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.changes_note_failed(inputs)
	if (locale === "cs") return __cs.changes_note_failed(inputs)
	return __en.changes_note_failed(inputs)
});
/**
* | output |
* | --- |
* | "Cancel this channel" |
*
* @param {Channel_CancelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channel_cancel = /** @type {((inputs?: Channel_CancelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channel_CancelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channel_cancel(inputs)
	if (locale === "cs") return __cs.channel_cancel(inputs)
	return __en.channel_cancel(inputs)
});
/**
* | output |
* | --- |
* | "The post won't go out on this channel. Other channels stay as they are." |
*
* @param {Channel_Cancel_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channel_cancel_body = /** @type {((inputs?: Channel_Cancel_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channel_Cancel_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channel_cancel_body(inputs)
	if (locale === "cs") return __cs.channel_cancel_body(inputs)
	return __en.channel_cancel_body(inputs)
});
/**
* | output |
* | --- |
* | "Cancel this channel?" |
*
* @param {Channel_Cancel_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const channel_cancel_title = /** @type {((inputs?: Channel_Cancel_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Channel_Cancel_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.channel_cancel_title(inputs)
	if (locale === "cs") return __cs.channel_cancel_title(inputs)
	return __en.channel_cancel_title(inputs)
});
/**
* | output |
* | --- |
* | "Channels are connected" |
*
* @param {Checks_ConnectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const checks_connected = /** @type {((inputs?: Checks_ConnectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Checks_ConnectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.checks_connected(inputs)
	if (locale === "cs") return __cs.checks_connected(inputs)
	return __en.checks_connected(inputs)
});
/**
* | output |
* | --- |
* | "{channel} has to be reconnected" |
*
* @param {Checks_DisconnectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const checks_disconnected = /** @type {((inputs: Checks_DisconnectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Checks_DisconnectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.checks_disconnected(inputs)
	if (locale === "cs") return __cs.checks_disconnected(inputs)
	return __en.checks_disconnected(inputs)
});
/**
* | output |
* | --- |
* | "The content couldn't be checked. Read it carefully." |
*
* @param {Checks_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const checks_failed = /** @type {((inputs?: Checks_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Checks_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.checks_failed(inputs)
	if (locale === "cs") return __cs.checks_failed(inputs)
	return __en.checks_failed(inputs)
});
/**
* | output |
* | --- |
* | "{channel}: {issue}" |
*
* @param {Checks_IssueInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const checks_issue = /** @type {((inputs: Checks_IssueInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Checks_IssueInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.checks_issue(inputs)
	if (locale === "cs") return __cs.checks_issue(inputs)
	return __en.checks_issue(inputs)
});
/**
* | output |
* | --- |
* | "Text, media and settings fit every network" |
*
* @param {Checks_PassedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const checks_passed = /** @type {((inputs?: Checks_PassedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Checks_PassedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.checks_passed(inputs)
	if (locale === "cs") return __cs.checks_passed(inputs)
	return __en.checks_passed(inputs)
});
/**
* | output |
* | --- |
* | "Checked" |
*
* @param {Checks_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const checks_title = /** @type {((inputs?: Checks_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Checks_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.checks_title(inputs)
	if (locale === "cs") return __cs.checks_title(inputs)
	return __en.checks_title(inputs)
});
/**
* | output |
* | --- |
* | "API key" |
*
* @param {Comments_Author_KeyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_author_key = /** @type {((inputs?: Comments_Author_KeyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_Author_KeyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_author_key(inputs)
	if (locale === "cs") return __cs.comments_author_key(inputs)
	return __en.comments_author_key(inputs)
});
/**
* | output |
* | --- |
* | "Team member" |
*
* @param {Comments_Author_MemberInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_author_member = /** @type {((inputs?: Comments_Author_MemberInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_Author_MemberInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_author_member(inputs)
	if (locale === "cs") return __cs.comments_author_member(inputs)
	return __en.comments_author_member(inputs)
});
/**
* | output |
* | --- |
* | "{name} (reviewer)" |
*
* @param {Comments_Author_ReviewerInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_author_reviewer = /** @type {((inputs: Comments_Author_ReviewerInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_Author_ReviewerInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_author_reviewer(inputs)
	if (locale === "cs") return __cs.comments_author_reviewer(inputs)
	return __en.comments_author_reviewer(inputs)
});
/**
* | output |
* | --- |
* | "Reviewer" |
*
* @param {Comments_Author_Reviewer_UnnamedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_author_reviewer_unnamed = /** @type {((inputs?: Comments_Author_Reviewer_UnnamedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_Author_Reviewer_UnnamedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_author_reviewer_unnamed(inputs)
	if (locale === "cs") return __cs.comments_author_reviewer_unnamed(inputs)
	return __en.comments_author_reviewer_unnamed(inputs)
});
/**
* | output |
* | --- |
* | "No comments yet." |
*
* @param {Comments_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_empty = /** @type {((inputs?: Comments_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_empty(inputs)
	if (locale === "cs") return __cs.comments_empty(inputs)
	return __en.comments_empty(inputs)
});
/**
* | output |
* | --- |
* | "The comments couldn't be loaded." |
*
* @param {Comments_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_failed = /** @type {((inputs?: Comments_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_failed(inputs)
	if (locale === "cs") return __cs.comments_failed(inputs)
	return __en.comments_failed(inputs)
});
/**
* | output |
* | --- |
* | "You can no longer comment here." |
*
* @param {Comments_ForbiddenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_forbidden = /** @type {((inputs?: Comments_ForbiddenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_ForbiddenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_forbidden(inputs)
	if (locale === "cs") return __cs.comments_forbidden(inputs)
	return __en.comments_forbidden(inputs)
});
/**
* | output |
* | --- |
* | "Add a comment" |
*
* @param {Comments_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_label = /** @type {((inputs?: Comments_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_label(inputs)
	if (locale === "cs") return __cs.comments_label(inputs)
	return __en.comments_label(inputs)
});
/**
* | output |
* | --- |
* | "Show more comments" |
*
* @param {Comments_MoreInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_more = /** @type {((inputs?: Comments_MoreInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_MoreInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_more(inputs)
	if (locale === "cs") return __cs.comments_more(inputs)
	return __en.comments_more(inputs)
});
/**
* | output |
* | --- |
* | "Your comment wasn't sent. Try again." |
*
* @param {Comments_Not_SentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_not_sent = /** @type {((inputs?: Comments_Not_SentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_Not_SentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_not_sent(inputs)
	if (locale === "cs") return __cs.comments_not_sent(inputs)
	return __en.comments_not_sent(inputs)
});
/**
* | output |
* | --- |
* | "The comment you're answering was deleted. Send your text as a new comment instead." |
*
* @param {Comments_Parent_GoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_parent_gone = /** @type {((inputs?: Comments_Parent_GoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_Parent_GoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_parent_gone(inputs)
	if (locale === "cs") return __cs.comments_parent_gone(inputs)
	return __en.comments_parent_gone(inputs)
});
/**
* | output |
* | --- |
* | "This post was deleted, so your comment wasn't sent." |
*
* @param {Comments_Post_GoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_post_gone = /** @type {((inputs?: Comments_Post_GoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_Post_GoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_post_gone(inputs)
	if (locale === "cs") return __cs.comments_post_gone(inputs)
	return __en.comments_post_gone(inputs)
});
/**
* | output |
* | --- |
* | "Reply" |
*
* @param {Comments_ReplyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_reply = /** @type {((inputs?: Comments_ReplyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_ReplyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_reply(inputs)
	if (locale === "cs") return __cs.comments_reply(inputs)
	return __en.comments_reply(inputs)
});
/**
* | output |
* | --- |
* | "Cancel" |
*
* @param {Comments_Reply_CancelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_reply_cancel = /** @type {((inputs?: Comments_Reply_CancelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_Reply_CancelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_reply_cancel(inputs)
	if (locale === "cs") return __cs.comments_reply_cancel(inputs)
	return __en.comments_reply_cancel(inputs)
});
/**
* | output |
* | --- |
* | "Your reply" |
*
* @param {Comments_Reply_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_reply_label = /** @type {((inputs?: Comments_Reply_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_Reply_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_reply_label(inputs)
	if (locale === "cs") return __cs.comments_reply_label(inputs)
	return __en.comments_reply_label(inputs)
});
/**
* | output |
* | --- |
* | "Send reply" |
*
* @param {Comments_Reply_SubmitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_reply_submit = /** @type {((inputs?: Comments_Reply_SubmitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_Reply_SubmitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_reply_submit(inputs)
	if (locale === "cs") return __cs.comments_reply_submit(inputs)
	return __en.comments_reply_submit(inputs)
});
/**
* | output |
* | --- |
* | "Sending…" |
*
* @param {Comments_SendingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_sending = /** @type {((inputs?: Comments_SendingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_SendingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_sending(inputs)
	if (locale === "cs") return __cs.comments_sending(inputs)
	return __en.comments_sending(inputs)
});
/**
* | output |
* | --- |
* | "Send comment" |
*
* @param {Comments_SubmitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_submit = /** @type {((inputs?: Comments_SubmitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_SubmitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_submit(inputs)
	if (locale === "cs") return __cs.comments_submit(inputs)
	return __en.comments_submit(inputs)
});
/**
* | output |
* | --- |
* | "Comments" |
*
* @param {Comments_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_title = /** @type {((inputs?: Comments_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_title(inputs)
	if (locale === "cs") return __cs.comments_title(inputs)
	return __en.comments_title(inputs)
});
/**
* | output |
* | --- |
* | "Email confirmed" |
*
* @param {Comments_VerifiedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const comments_verified = /** @type {((inputs?: Comments_VerifiedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Comments_VerifiedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.comments_verified(inputs)
	if (locale === "cs") return __cs.comments_verified(inputs)
	return __en.comments_verified(inputs)
});
/**
* | output |
* | --- |
* | "Further down: {parts}" |
*
* @param {Content_BelowInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const content_below = /** @type {((inputs: Content_BelowInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Content_BelowInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.content_below(inputs)
	if (locale === "cs") return __cs.content_below(inputs)
	return __en.content_below(inputs)
});
/**
* | output |
* | --- |
* | "No text" |
*
* @param {Content_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const content_empty = /** @type {((inputs?: Content_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Content_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.content_empty(inputs)
	if (locale === "cs") return __cs.content_empty(inputs)
	return __en.content_empty(inputs)
});
/**
* | output |
* | --- |
* | "What goes out on {channel}" |
*
* @param {Content_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const content_label = /** @type {((inputs: Content_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Content_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.content_label(inputs)
	if (locale === "cs") return __cs.content_label(inputs)
	return __en.content_label(inputs)
});
/**
* | output |
* | --- |
* | "The cover isn't set." |
*
* @param {Cover_Result_Not_SetInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const cover_result_not_set = /** @type {((inputs?: Cover_Result_Not_SetInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cover_Result_Not_SetInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.cover_result_not_set(inputs)
	if (locale === "cs") return __cs.cover_result_not_set(inputs)
	return __en.cover_result_not_set(inputs)
});
/**
* | output |
* | --- |
* | "The time for setting the cover is over. The result isn't recorded yet." |
*
* @param {Cover_Result_OverInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const cover_result_over = /** @type {((inputs?: Cover_Result_OverInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cover_Result_OverInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.cover_result_over(inputs)
	if (locale === "cs") return __cs.cover_result_over(inputs)
	return __en.cover_result_over(inputs)
});
/**
* | output |
* | --- |
* | "The cover is set." |
*
* @param {Cover_Result_SetInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const cover_result_set = /** @type {((inputs?: Cover_Result_SetInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cover_Result_SetInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.cover_result_set(inputs)
	if (locale === "cs") return __cs.cover_result_set(inputs)
	return __en.cover_result_set(inputs)
});
/**
* | output |
* | --- |
* | "Stop setting the cover" |
*
* @param {Cover_Result_StopInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const cover_result_stop = /** @type {((inputs?: Cover_Result_StopInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cover_Result_StopInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.cover_result_stop(inputs)
	if (locale === "cs") return __cs.cover_result_stop(inputs)
	return __en.cover_result_stop(inputs)
});
/**
* | output |
* | --- |
* | "Do this when you have set a picture on the network yourself, so that Kronaut doesn't replace it. The video stays live. You can't start it again." |
*
* @param {Cover_Result_Stop_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const cover_result_stop_body = /** @type {((inputs?: Cover_Result_Stop_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cover_Result_Stop_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.cover_result_stop_body(inputs)
	if (locale === "cs") return __cs.cover_result_stop_body(inputs)
	return __en.cover_result_stop_body(inputs)
});
/**
* | output |
* | --- |
* | "Keep trying" |
*
* @param {Cover_Result_Stop_KeepInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const cover_result_stop_keep = /** @type {((inputs?: Cover_Result_Stop_KeepInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cover_Result_Stop_KeepInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.cover_result_stop_keep(inputs)
	if (locale === "cs") return __cs.cover_result_stop_keep(inputs)
	return __en.cover_result_stop_keep(inputs)
});
/**
* | output |
* | --- |
* | "Stop setting the cover?" |
*
* @param {Cover_Result_Stop_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const cover_result_stop_title = /** @type {((inputs?: Cover_Result_Stop_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cover_Result_Stop_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.cover_result_stop_title(inputs)
	if (locale === "cs") return __cs.cover_result_stop_title(inputs)
	return __en.cover_result_stop_title(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut no longer sets the cover." |
*
* @param {Cover_Result_StoppedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const cover_result_stopped = /** @type {((inputs?: Cover_Result_StoppedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cover_Result_StoppedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.cover_result_stopped(inputs)
	if (locale === "cs") return __cs.cover_result_stopped(inputs)
	return __en.cover_result_stopped(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut no longer sets the cover. One answer was unclear, so it may be set already." |
*
* @param {Cover_Result_Stopped_UnclearInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const cover_result_stopped_unclear = /** @type {((inputs?: Cover_Result_Stopped_UnclearInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cover_Result_Stopped_UnclearInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.cover_result_stopped_unclear(inputs)
	if (locale === "cs") return __cs.cover_result_stopped_unclear(inputs)
	return __en.cover_result_stopped_unclear(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut stops after the try that is under way." |
*
* @param {Cover_Result_StoppingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const cover_result_stopping = /** @type {((inputs?: Cover_Result_StoppingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cover_Result_StoppingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.cover_result_stopping(inputs)
	if (locale === "cs") return __cs.cover_result_stopping(inputs)
	return __en.cover_result_stopping(inputs)
});
/**
* | output |
* | --- |
* | "Cover" |
*
* @param {Cover_Result_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const cover_result_title = /** @type {((inputs?: Cover_Result_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cover_Result_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.cover_result_title(inputs)
	if (locale === "cs") return __cs.cover_result_title(inputs)
	return __en.cover_result_title(inputs)
});
/**
* | output |
* | --- |
* | "The cover may be missing. Please look at the video." |
*
* @param {Cover_Result_UnclearInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const cover_result_unclear = /** @type {((inputs?: Cover_Result_UnclearInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cover_Result_UnclearInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.cover_result_unclear(inputs)
	if (locale === "cs") return __cs.cover_result_unclear(inputs)
	return __en.cover_result_unclear(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut sets the cover once the video is ready. It tries until {when}." |
*
* @param {Cover_Result_WaitingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const cover_result_waiting = /** @type {((inputs: Cover_Result_WaitingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cover_Result_WaitingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.cover_result_waiting(inputs)
	if (locale === "cs") return __cs.cover_result_waiting(inputs)
	return __en.cover_result_waiting(inputs)
});
/**
* | output |
* | --- |
* | "Last try: the network app isn't working. An administrator can check it." |
*
* @param {Cover_Result_Waits_AppInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const cover_result_waits_app = /** @type {((inputs?: Cover_Result_Waits_AppInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cover_Result_Waits_AppInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.cover_result_waits_app(inputs)
	if (locale === "cs") return __cs.cover_result_waits_app(inputs)
	return __en.cover_result_waits_app(inputs)
});
/**
* | output |
* | --- |
* | "Last try: the channel needs to be connected again." |
*
* @param {Cover_Result_Waits_ChannelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const cover_result_waits_channel = /** @type {((inputs?: Cover_Result_Waits_ChannelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cover_Result_Waits_ChannelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.cover_result_waits_channel(inputs)
	if (locale === "cs") return __cs.cover_result_waits_channel(inputs)
	return __en.cover_result_waits_channel(inputs)
});
/**
* | output |
* | --- |
* | "Last try: the network couldn't take the picture." |
*
* @param {Cover_Result_Waits_NetworkInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const cover_result_waits_network = /** @type {((inputs?: Cover_Result_Waits_NetworkInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cover_Result_Waits_NetworkInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.cover_result_waits_network(inputs)
	if (locale === "cs") return __cs.cover_result_waits_network(inputs)
	return __en.cover_result_waits_network(inputs)
});
/**
* | output |
* | --- |
* | "Last try: the network is still processing the video." |
*
* @param {Cover_Result_Waits_ProcessingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const cover_result_waits_processing = /** @type {((inputs?: Cover_Result_Waits_ProcessingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cover_Result_Waits_ProcessingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.cover_result_waits_processing(inputs)
	if (locale === "cs") return __cs.cover_result_waits_processing(inputs)
	return __en.cover_result_waits_processing(inputs)
});
/**
* | output |
* | --- |
* | "Last try: the network's limit was used up." |
*
* @param {Cover_Result_Waits_QuotaInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const cover_result_waits_quota = /** @type {((inputs?: Cover_Result_Waits_QuotaInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cover_Result_Waits_QuotaInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.cover_result_waits_quota(inputs)
	if (locale === "cs") return __cs.cover_result_waits_quota(inputs)
	return __en.cover_result_waits_quota(inputs)
});
/**
* | output |
* | --- |
* | "Last try: the answer was unclear, so Kronaut sends the same picture again." |
*
* @param {Cover_Result_Waits_UnclearInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const cover_result_waits_unclear = /** @type {((inputs?: Cover_Result_Waits_UnclearInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Cover_Result_Waits_UnclearInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.cover_result_waits_unclear(inputs)
	if (locale === "cs") return __cs.cover_result_waits_unclear(inputs)
	return __en.cover_result_waits_unclear(inputs)
});
/**
* | output |
* | --- |
* | "You approved “{text}”." |
*
* @param {Decided_ApproveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const decided_approve = /** @type {((inputs: Decided_ApproveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Decided_ApproveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.decided_approve(inputs)
	if (locale === "cs") return __cs.decided_approve(inputs)
	return __en.decided_approve(inputs)
});
/**
* | output |
* | --- |
* | "You asked for changes to “{text}”." |
*
* @param {Decided_ChangesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const decided_changes = /** @type {((inputs: Decided_ChangesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Decided_ChangesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.decided_changes(inputs)
	if (locale === "cs") return __cs.decided_changes(inputs)
	return __en.decided_changes(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} more approved post isn't scheduled yet" |
* | * | "{count} more approved posts aren't scheduled yet" |
*
* @param {Decided_MoreInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const decided_more = /** @type {((inputs: Decided_MoreInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Decided_MoreInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.decided_more(inputs)
	if (locale === "cs") return __cs.decided_more(inputs)
	return __en.decided_more(inputs)
});
/**
* | output |
* | --- |
* | "Show it" |
*
* @param {Decided_OpenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const decided_open = /** @type {((inputs?: Decided_OpenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Decided_OpenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.decided_open(inputs)
	if (locale === "cs") return __cs.decided_open(inputs)
	return __en.decided_open(inputs)
});
/**
* | output |
* | --- |
* | "Pick a time" |
*
* @param {Decided_Pick_TimeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const decided_pick_time = /** @type {((inputs?: Decided_Pick_TimeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Decided_Pick_TimeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.decided_pick_time(inputs)
	if (locale === "cs") return __cs.decided_pick_time(inputs)
	return __en.decided_pick_time(inputs)
});
/**
* | output |
* | --- |
* | "You rejected “{text}”." |
*
* @param {Decided_RejectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const decided_reject = /** @type {((inputs: Decided_RejectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Decided_RejectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.decided_reject(inputs)
	if (locale === "cs") return __cs.decided_reject(inputs)
	return __en.decided_reject(inputs)
});
/**
* | output |
* | --- |
* | "Its series schedules it within a few minutes, unless the series is paused or stopped." |
*
* @param {Decided_SeriesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const decided_series = /** @type {((inputs?: Decided_SeriesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Decided_SeriesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.decided_series(inputs)
	if (locale === "cs") return __cs.decided_series(inputs)
	return __en.decided_series(inputs)
});
/**
* | output |
* | --- |
* | "It isn't scheduled yet." |
*
* @param {Decided_UnscheduledInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const decided_unscheduled = /** @type {((inputs?: Decided_UnscheduledInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Decided_UnscheduledInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.decided_unscheduled(inputs)
	if (locale === "cs") return __cs.decided_unscheduled(inputs)
	return __en.decided_unscheduled(inputs)
});
/**
* | output |
* | --- |
* | "It still needs another approval." |
*
* @param {Decided_WaitsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const decided_waits = /** @type {((inputs?: Decided_WaitsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Decided_WaitsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.decided_waits(inputs)
	if (locale === "cs") return __cs.decided_waits(inputs)
	return __en.decided_waits(inputs)
});
/**
* | output |
* | --- |
* | "Your decision" |
*
* @param {Decision_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const decision_label = /** @type {((inputs?: Decision_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Decision_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.decision_label(inputs)
	if (locale === "cs") return __cs.decision_label(inputs)
	return __en.decision_label(inputs)
});
/**
* | output |
* | --- |
* | "This post has changed. Loading its latest version…" |
*
* @param {Decision_RefreshingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const decision_refreshing = /** @type {((inputs?: Decision_RefreshingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Decision_RefreshingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.decision_refreshing(inputs)
	if (locale === "cs") return __cs.decision_refreshing(inputs)
	return __en.decision_refreshing(inputs)
});
/**
* | output |
* | --- |
* | "Recent copies" |
*
* @param {Evergreen_CopiesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const evergreen_copies = /** @type {((inputs?: Evergreen_CopiesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Evergreen_CopiesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.evergreen_copies(inputs)
	if (locale === "cs") return __cs.evergreen_copies(inputs)
	return __en.evergreen_copies(inputs)
});
/**
* | output |
* | --- |
* | "{channel}, {when}" |
*
* @param {Evergreen_CopyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const evergreen_copy = /** @type {((inputs: Evergreen_CopyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Evergreen_CopyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.evergreen_copy(inputs)
	if (locale === "cs") return __cs.evergreen_copy(inputs)
	return __en.evergreen_copy(inputs)
});
/**
* | output |
* | --- |
* | "Evergreen" |
*
* @param {Evergreen_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const evergreen_label = /** @type {((inputs?: Evergreen_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Evergreen_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.evergreen_label(inputs)
	if (locale === "cs") return __cs.evergreen_label(inputs)
	return __en.evergreen_label(inputs)
});
/**
* | output |
* | --- |
* | "The video of this post was deleted after publishing. Duplicate the post and add the video again in the copy. If it's the same file, it comes back here too." |
*
* @param {Evergreen_Media_ClearedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const evergreen_media_cleared = /** @type {((inputs?: Evergreen_Media_ClearedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Evergreen_Media_ClearedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.evergreen_media_cleared(inputs)
	if (locale === "cs") return __cs.evergreen_media_cleared(inputs)
	return __en.evergreen_media_cleared(inputs)
});
/**
* | reason | output |
* | --- | --- |
* | "owner_lost" | "Removed: its owner can no longer schedule posts." |
* | * | "Removed: a copy couldn't be created." |
*
* @param {Evergreen_ReasonInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const evergreen_reason = /** @type {((inputs: Evergreen_ReasonInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Evergreen_ReasonInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.evergreen_reason(inputs)
	if (locale === "cs") return __cs.evergreen_reason(inputs)
	return __en.evergreen_reason(inputs)
});
/**
* | output |
* | --- |
* | "Audience" |
*
* @param {Fact_AudienceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const fact_audience = /** @type {((inputs?: Fact_AudienceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Fact_AudienceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.fact_audience(inputs)
	if (locale === "cs") return __cs.fact_audience(inputs)
	return __en.fact_audience(inputs)
});
/**
* | output |
* | --- |
* | "Board" |
*
* @param {Fact_BoardInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const fact_board = /** @type {((inputs?: Fact_BoardInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Fact_BoardInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.fact_board(inputs)
	if (locale === "cs") return __cs.fact_board(inputs)
	return __en.fact_board(inputs)
});
/**
* | output |
* | --- |
* | "Channel default" |
*
* @param {Fact_Channel_DefaultInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const fact_channel_default = /** @type {((inputs?: Fact_Channel_DefaultInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Fact_Channel_DefaultInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.fact_channel_default(inputs)
	if (locale === "cs") return __cs.fact_channel_default(inputs)
	return __en.fact_channel_default(inputs)
});
/**
* | output |
* | --- |
* | "Cover taken at {seconds} s" |
*
* @param {Fact_CoverInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const fact_cover = /** @type {((inputs: Fact_CoverInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Fact_CoverInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.fact_cover(inputs)
	if (locale === "cs") return __cs.fact_cover(inputs)
	return __en.fact_cover(inputs)
});
/**
* | output |
* | --- |
* | "Made for kids" |
*
* @param {Fact_KidsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const fact_kids = /** @type {((inputs?: Fact_KidsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Fact_KidsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.fact_kids(inputs)
	if (locale === "cs") return __cs.fact_kids(inputs)
	return __en.fact_kids(inputs)
});
/**
* | output |
* | --- |
* | "Link" |
*
* @param {Fact_LinkInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const fact_link = /** @type {((inputs?: Fact_LinkInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Fact_LinkInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.fact_link(inputs)
	if (locale === "cs") return __cs.fact_link(inputs)
	return __en.fact_link(inputs)
});
/**
* | output |
* | --- |
* | "Not set" |
*
* @param {Fact_MissingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const fact_missing = /** @type {((inputs?: Fact_MissingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Fact_MissingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.fact_missing(inputs)
	if (locale === "cs") return __cs.fact_missing(inputs)
	return __en.fact_missing(inputs)
});
/**
* | output |
* | --- |
* | "Not made for kids" |
*
* @param {Fact_Not_KidsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const fact_not_kids = /** @type {((inputs?: Fact_Not_KidsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Fact_Not_KidsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.fact_not_kids(inputs)
	if (locale === "cs") return __cs.fact_not_kids(inputs)
	return __en.fact_not_kids(inputs)
});
/**
* | output |
* | --- |
* | "@everyone and @here notify people" |
*
* @param {Fact_PingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const fact_ping = /** @type {((inputs?: Fact_PingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Fact_PingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.fact_ping(inputs)
	if (locale === "cs") return __cs.fact_ping(inputs)
	return __en.fact_ping(inputs)
});
/**
* | output |
* | --- |
* | "Private" |
*
* @param {Fact_PrivateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const fact_private = /** @type {((inputs?: Fact_PrivateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Fact_PrivateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.fact_private(inputs)
	if (locale === "cs") return __cs.fact_private(inputs)
	return __en.fact_private(inputs)
});
/**
* | output |
* | --- |
* | "Public" |
*
* @param {Fact_PublicInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const fact_public = /** @type {((inputs?: Fact_PublicInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Fact_PublicInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.fact_public(inputs)
	if (locale === "cs") return __cs.fact_public(inputs)
	return __en.fact_public(inputs)
});
/**
* | output |
* | --- |
* | "Sent without notifications" |
*
* @param {Fact_SilentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const fact_silent = /** @type {((inputs?: Fact_SilentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Fact_SilentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.fact_silent(inputs)
	if (locale === "cs") return __cs.fact_silent(inputs)
	return __en.fact_silent(inputs)
});
/**
* | output |
* | --- |
* | "Title" |
*
* @param {Fact_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const fact_title = /** @type {((inputs?: Fact_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Fact_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.fact_title(inputs)
	if (locale === "cs") return __cs.fact_title(inputs)
	return __en.fact_title(inputs)
});
/**
* | output |
* | --- |
* | "Unlisted" |
*
* @param {Fact_UnlistedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const fact_unlisted = /** @type {((inputs?: Fact_UnlistedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Fact_UnlistedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.fact_unlisted(inputs)
	if (locale === "cs") return __cs.fact_unlisted(inputs)
	return __en.fact_unlisted(inputs)
});
/**
* | output |
* | --- |
* | "Visibility" |
*
* @param {Fact_VisibilityInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const fact_visibility = /** @type {((inputs?: Fact_VisibilityInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Fact_VisibilityInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.fact_visibility(inputs)
	if (locale === "cs") return __cs.fact_visibility(inputs)
	return __en.fact_visibility(inputs)
});
/**
* | output |
* | --- |
* | "YouTube tags" |
*
* @param {Fact_Youtube_TagsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const fact_youtube_tags = /** @type {((inputs?: Fact_Youtube_TagsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Fact_Youtube_TagsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.fact_youtube_tags(inputs)
	if (locale === "cs") return __cs.fact_youtube_tags(inputs)
	return __en.fact_youtube_tags(inputs)
});
/**
* | output |
* | --- |
* | "{time} after the part before" |
*
* @param {Item_DelayInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const item_delay = /** @type {((inputs: Item_DelayInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Item_DelayInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.item_delay(inputs)
	if (locale === "cs") return __cs.item_delay(inputs)
	return __en.item_delay(inputs)
});
/**
* | output |
* | --- |
* | "First comment" |
*
* @param {Item_First_CommentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const item_first_comment = /** @type {((inputs?: Item_First_CommentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Item_First_CommentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.item_first_comment(inputs)
	if (locale === "cs") return __cs.item_first_comment(inputs)
	return __en.item_first_comment(inputs)
});
/**
* | output |
* | --- |
* | "Reply {position}" |
*
* @param {Item_ReplyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const item_reply = /** @type {((inputs: Item_ReplyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Item_ReplyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.item_reply(inputs)
	if (locale === "cs") return __cs.item_reply(inputs)
	return __en.item_reply(inputs)
});
/**
* | output |
* | --- |
* | "Alt text: {text}" |
*
* @param {Media_AltInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_alt = /** @type {((inputs: Media_AltInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_AltInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_alt(inputs)
	if (locale === "cs") return __cs.media_alt(inputs)
	return __en.media_alt(inputs)
});
/**
* | output |
* | --- |
* | "Download: {name}" |
*
* @param {Media_Download_NamedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_download_named = /** @type {((inputs: Media_Download_NamedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_Download_NamedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_download_named(inputs)
	if (locale === "cs") return __cs.media_download_named(inputs)
	return __en.media_download_named(inputs)
});
/**
* | output |
* | --- |
* | "File {position}" |
*
* @param {Media_FileInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_file = /** @type {((inputs: Media_FileInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_FileInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_file(inputs)
	if (locale === "cs") return __cs.media_file(inputs)
	return __en.media_file(inputs)
});
/**
* | output |
* | --- |
* | "Image {position}" |
*
* @param {Media_ImageInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_image = /** @type {((inputs: Media_ImageInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_ImageInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_image(inputs)
	if (locale === "cs") return __cs.media_image(inputs)
	return __en.media_image(inputs)
});
/**
* | output |
* | --- |
* | "No alt text" |
*
* @param {Media_No_AltInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_no_alt = /** @type {((inputs?: Media_No_AltInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_No_AltInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_no_alt(inputs)
	if (locale === "cs") return __cs.media_no_alt(inputs)
	return __en.media_no_alt(inputs)
});
/**
* | output |
* | --- |
* | "This file can't be shown. Don't rely on this preview." |
*
* @param {Media_UnavailableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_unavailable = /** @type {((inputs?: Media_UnavailableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_UnavailableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_unavailable(inputs)
	if (locale === "cs") return __cs.media_unavailable(inputs)
	return __en.media_unavailable(inputs)
});
/**
* | output |
* | --- |
* | "This video can't be played here. You see only a picture from it." |
*
* @param {Media_UnplayableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_unplayable = /** @type {((inputs?: Media_UnplayableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_UnplayableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_unplayable(inputs)
	if (locale === "cs") return __cs.media_unplayable(inputs)
	return __en.media_unplayable(inputs)
});
/**
* | output |
* | --- |
* | "Video {position}" |
*
* @param {Media_VideoInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_video = /** @type {((inputs: Media_VideoInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_VideoInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_video(inputs)
	if (locale === "cs") return __cs.media_video(inputs)
	return __en.media_video(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} video" |
* | * | "{count} videos" |
*
* @param {Media_VideosInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const media_videos = /** @type {((inputs: Media_VideosInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Media_VideosInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.media_videos(inputs)
	if (locale === "cs") return __cs.media_videos(inputs)
	return __en.media_videos(inputs)
});
/**
* | output |
* | --- |
* | "Shown as on" |
*
* @param {Networks_LabelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const networks_label = /** @type {((inputs?: Networks_LabelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Networks_LabelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.networks_label(inputs)
	if (locale === "cs") return __cs.networks_label(inputs)
	return __en.networks_label(inputs)
});
/**
* | output |
* | --- |
* | "own version" |
*
* @param {Networks_OwnInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const networks_own = /** @type {((inputs?: Networks_OwnInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Networks_OwnInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.networks_own(inputs)
	if (locale === "cs") return __cs.networks_own(inputs)
	return __en.networks_own(inputs)
});
/**
* | output |
* | --- |
* | "Note from the agent" |
*
* @param {Note_From_KeyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const note_from_key = /** @type {((inputs?: Note_From_KeyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Note_From_KeyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.note_from_key(inputs)
	if (locale === "cs") return __cs.note_from_key(inputs)
	return __en.note_from_key(inputs)
});
/**
* | output |
* | --- |
* | "Note from the requester" |
*
* @param {Note_From_MemberInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const note_from_member = /** @type {((inputs?: Note_From_MemberInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Note_From_MemberInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.note_from_member(inputs)
	if (locale === "cs") return __cs.note_from_member(inputs)
	return __en.note_from_member(inputs)
});
/**
* | output |
* | --- |
* | "Your note" |
*
* @param {Note_From_YouInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const note_from_you = /** @type {((inputs?: Note_From_YouInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Note_From_YouInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.note_from_you(inputs)
	if (locale === "cs") return __cs.note_from_you(inputs)
	return __en.note_from_you(inputs)
});
/**
* | output |
* | --- |
* | "Copy link" |
*
* @param {Post_Copy_LinkInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const post_copy_link = /** @type {((inputs?: Post_Copy_LinkInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Post_Copy_LinkInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.post_copy_link(inputs)
	if (locale === "cs") return __cs.post_copy_link(inputs)
	return __en.post_copy_link(inputs)
});
/**
* | output |
* | --- |
* | "Text customized for this channel" |
*
* @param {Post_CustomizedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const post_customized = /** @type {((inputs?: Post_CustomizedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Post_CustomizedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.post_customized(inputs)
	if (locale === "cs") return __cs.post_customized(inputs)
	return __en.post_customized(inputs)
});
/**
* | output |
* | --- |
* | "Link copied." |
*
* @param {Post_Link_CopiedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const post_link_copied = /** @type {((inputs?: Post_Link_CopiedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Post_Link_CopiedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.post_link_copied(inputs)
	if (locale === "cs") return __cs.post_link_copied(inputs)
	return __en.post_link_copied(inputs)
});
/**
* | output |
* | --- |
* | "Couldn't copy the link." |
*
* @param {Post_Link_Copy_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const post_link_copy_failed = /** @type {((inputs?: Post_Link_Copy_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Post_Link_Copy_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.post_link_copy_failed(inputs)
	if (locale === "cs") return __cs.post_link_copy_failed(inputs)
	return __en.post_link_copy_failed(inputs)
});
/**
* | output |
* | --- |
* | "Published {when}" |
*
* @param {Post_Published_AtInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const post_published_at = /** @type {((inputs: Post_Published_AtInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Post_Published_AtInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.post_published_at(inputs)
	if (locale === "cs") return __cs.post_published_at(inputs)
	return __en.post_published_at(inputs)
});
/**
* | output |
* | --- |
* | "As soon as possible" |
*
* @param {Post_Schedule_AsapInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const post_schedule_asap = /** @type {((inputs?: Post_Schedule_AsapInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Post_Schedule_AsapInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.post_schedule_asap(inputs)
	if (locale === "cs") return __cs.post_schedule_asap(inputs)
	return __en.post_schedule_asap(inputs)
});
/**
* | output |
* | --- |
* | "Scheduled for {when}" |
*
* @param {Post_Schedule_AtInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const post_schedule_at = /** @type {((inputs: Post_Schedule_AtInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Post_Schedule_AtInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.post_schedule_at(inputs)
	if (locale === "cs") return __cs.post_schedule_at(inputs)
	return __en.post_schedule_at(inputs)
});
/**
* | output |
* | --- |
* | "Scheduled for {when} ({tz})" |
*
* @param {Post_Schedule_At_TzInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const post_schedule_at_tz = /** @type {((inputs: Post_Schedule_At_TzInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Post_Schedule_At_TzInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.post_schedule_at_tz(inputs)
	if (locale === "cs") return __cs.post_schedule_at_tz(inputs)
	return __en.post_schedule_at_tz(inputs)
});
/**
* | output |
* | --- |
* | "Not scheduled" |
*
* @param {Post_Schedule_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const post_schedule_none = /** @type {((inputs?: Post_Schedule_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Post_Schedule_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.post_schedule_none(inputs)
	if (locale === "cs") return __cs.post_schedule_none(inputs)
	return __en.post_schedule_none(inputs)
});
/**
* | kind | output |
* | --- | --- |
* | "unauthorized" | "Not shortened: the shortener refused the API key." |
* | "refused" | "Not shortened: the shortener refused this link." |
* | "rate_limited" | "Not shortened: the shortener got too many requests." |
* | "unavailable" | "Not shortened: the shortener couldn't be reached." |
* | "timed_out" | "Not shortened: the shortener took too long to answer." |
* | "url_blocked" | "Not shortened: the shortener's address isn't allowed." |
* | "conflict" | "Not shortened: the shortener already has a different link under this ID." |
* | "invalid_response" | "Not shortened: the shortener's answer couldn't be read." |
* | * | "Not shortened." |
*
* @param {Post_Short_Link_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const post_short_link_failed = /** @type {((inputs: Post_Short_Link_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Post_Short_Link_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.post_short_link_failed(inputs)
	if (locale === "cs") return __cs.post_short_link_failed(inputs)
	return __en.post_short_link_failed(inputs)
});
/**
* | output |
* | --- |
* | "Will be shortened when published" |
*
* @param {Post_Short_Link_PendingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const post_short_link_pending = /** @type {((inputs?: Post_Short_Link_PendingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Post_Short_Link_PendingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.post_short_link_pending(inputs)
	if (locale === "cs") return __cs.post_short_link_pending(inputs)
	return __en.post_short_link_pending(inputs)
});
/**
* | output |
* | --- |
* | "Short links" |
*
* @param {Post_Short_Links_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const post_short_links_title = /** @type {((inputs?: Post_Short_Links_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Post_Short_Links_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.post_short_links_title(inputs)
	if (locale === "cs") return __cs.post_short_links_title(inputs)
	return __en.post_short_links_title(inputs)
});
/**
* | output |
* | --- |
* | "Signature: {text}" |
*
* @param {Post_SignatureInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const post_signature = /** @type {((inputs: Post_SignatureInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Post_SignatureInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.post_signature(inputs)
	if (locale === "cs") return __cs.post_signature(inputs)
	return __en.post_signature(inputs)
});
/**
* | output |
* | --- |
* | "Nothing else waits for approval." |
*
* @param {Queue_All_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const queue_all_done = /** @type {((inputs?: Queue_All_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Queue_All_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.queue_all_done(inputs)
	if (locale === "cs") return __cs.queue_all_done(inputs)
	return __en.queue_all_done(inputs)
});
/**
* | output |
* | --- |
* | "Nothing waits for approval here." |
*
* @param {Queue_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const queue_empty = /** @type {((inputs?: Queue_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Queue_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.queue_empty(inputs)
	if (locale === "cs") return __cs.queue_empty(inputs)
	return __en.queue_empty(inputs)
});
/**
* | output |
* | --- |
* | "The other requests couldn't be loaded." |
*
* @param {Queue_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const queue_failed = /** @type {((inputs?: Queue_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Queue_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.queue_failed(inputs)
	if (locale === "cs") return __cs.queue_failed(inputs)
	return __en.queue_failed(inputs)
});
/**
* | output |
* | --- |
* | "To approve" |
*
* @param {Queue_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const queue_title = /** @type {((inputs?: Queue_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Queue_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.queue_title(inputs)
	if (locale === "cs") return __cs.queue_title(inputs)
	return __en.queue_title(inputs)
});
/**
* | output |
* | --- |
* | "This list is full. More posts wait for approval than it shows." |
*
* @param {Queue_TruncatedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const queue_truncated = /** @type {((inputs?: Queue_TruncatedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Queue_TruncatedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.queue_truncated(inputs)
	if (locale === "cs") return __cs.queue_truncated(inputs)
	return __en.queue_truncated(inputs)
});
/**
* | output |
* | --- |
* | "Cancel the rest" |
*
* @param {Rest_CancelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const rest_cancel = /** @type {((inputs?: Rest_CancelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Rest_CancelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.rest_cancel(inputs)
	if (locale === "cs") return __cs.rest_cancel(inputs)
	return __en.rest_cancel(inputs)
});
/**
* | output |
* | --- |
* | "The live post stays. Replies and the first comment that haven't gone out yet won't be sent." |
*
* @param {Rest_Cancel_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const rest_cancel_body = /** @type {((inputs?: Rest_Cancel_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Rest_Cancel_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.rest_cancel_body(inputs)
	if (locale === "cs") return __cs.rest_cancel_body(inputs)
	return __en.rest_cancel_body(inputs)
});
/**
* | output |
* | --- |
* | "Keep it" |
*
* @param {Rest_Cancel_KeepInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const rest_cancel_keep = /** @type {((inputs?: Rest_Cancel_KeepInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Rest_Cancel_KeepInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.rest_cancel_keep(inputs)
	if (locale === "cs") return __cs.rest_cancel_keep(inputs)
	return __en.rest_cancel_keep(inputs)
});
/**
* | output |
* | --- |
* | "Cancel what is still to be sent?" |
*
* @param {Rest_Cancel_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const rest_cancel_title = /** @type {((inputs?: Rest_Cancel_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Rest_Cancel_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.rest_cancel_title(inputs)
	if (locale === "cs") return __cs.rest_cancel_title(inputs)
	return __en.rest_cancel_title(inputs)
});
/**
* | output |
* | --- |
* | "Next part {when}" |
*
* @param {Rest_NextInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const rest_next = /** @type {((inputs: Rest_NextInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Rest_NextInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.rest_next(inputs)
	if (locale === "cs") return __cs.rest_next(inputs)
	return __en.rest_next(inputs)
});
/**
* | output |
* | --- |
* | "Next: {when} ({tz})" |
*
* @param {Series_NextInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const series_next = /** @type {((inputs: Series_NextInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Series_NextInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.series_next(inputs)
	if (locale === "cs") return __cs.series_next(inputs)
	return __en.series_next(inputs)
});
/**
* | output |
* | --- |
* | "Resume series" |
*
* @param {Series_ResumeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const series_resume = /** @type {((inputs?: Series_ResumeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Series_ResumeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.series_resume(inputs)
	if (locale === "cs") return __cs.series_resume(inputs)
	return __en.series_resume(inputs)
});
/**
* | state | output |
* | --- | --- |
* | "paused" | "Paused: its owner can no longer schedule posts." |
* | "ended" | "The series has ended." |
* | "failed" | "Paused: a post couldn't be scheduled." |
* | * | "The series was stopped." |
*
* @param {Series_StateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const series_state = /** @type {((inputs: Series_StateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Series_StateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.series_state(inputs)
	if (locale === "cs") return __cs.series_state(inputs)
	return __en.series_state(inputs)
});
/**
* | output |
* | --- |
* | "Stop series" |
*
* @param {Series_StopInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const series_stop = /** @type {((inputs?: Series_StopInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Series_StopInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.series_stop(inputs)
	if (locale === "cs") return __cs.series_stop(inputs)
	return __en.series_stop(inputs)
});
/**
* | output |
* | --- |
* | "Stop this series? Posts already created stay as they are." |
*
* @param {Series_Stop_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const series_stop_body = /** @type {((inputs?: Series_Stop_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Series_Stop_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.series_stop_body(inputs)
	if (locale === "cs") return __cs.series_stop_body(inputs)
	return __en.series_stop_body(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{value} click" |
* | * | "{value} clicks" |
*
* @param {Short_Link_ClicksInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const short_link_clicks = /** @type {((inputs: Short_Link_ClicksInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Short_Link_ClicksInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.short_link_clicks(inputs)
	if (locale === "cs") return __cs.short_link_clicks(inputs)
	return __en.short_link_clicks(inputs)
});
/**
* | output |
* | --- |
* | "Clicks not counted yet" |
*
* @param {Short_Link_Clicks_UnreadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const short_link_clicks_unread = /** @type {((inputs?: Short_Link_Clicks_UnreadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Short_Link_Clicks_UnreadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.short_link_clicks_unread(inputs)
	if (locale === "cs") return __cs.short_link_clicks_unread(inputs)
	return __en.short_link_clicks_unread(inputs)
});
/**
* | output |
* | --- |
* | "Pause video" |
*
* @param {Video_PauseInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const video_pause = /** @type {((inputs?: Video_PauseInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Video_PauseInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.video_pause(inputs)
	if (locale === "cs") return __cs.video_pause(inputs)
	return __en.video_pause(inputs)
});
/**
* | output |
* | --- |
* | "Play video" |
*
* @param {Video_PlayInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const video_play = /** @type {((inputs?: Video_PlayInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Video_PlayInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.video_play(inputs)
	if (locale === "cs") return __cs.video_play(inputs)
	return __en.video_play(inputs)
});
/**
* | output |
* | --- |
* | "Position in the video" |
*
* @param {Video_PositionInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const video_position = /** @type {((inputs?: Video_PositionInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Video_PositionInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.video_position(inputs)
	if (locale === "cs") return __cs.video_position(inputs)
	return __en.video_position(inputs)
});
/**
* | output |
* | --- |
* | "Turn sound off" |
*
* @param {Video_Sound_OffInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const video_sound_off = /** @type {((inputs?: Video_Sound_OffInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Video_Sound_OffInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.video_sound_off(inputs)
	if (locale === "cs") return __cs.video_sound_off(inputs)
	return __en.video_sound_off(inputs)
});
/**
* | output |
* | --- |
* | "Turn sound on" |
*
* @param {Video_Sound_OnInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const video_sound_on = /** @type {((inputs?: Video_Sound_OnInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Video_Sound_OnInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.video_sound_on(inputs)
	if (locale === "cs") return __cs.video_sound_on(inputs)
	return __en.video_sound_on(inputs)
});
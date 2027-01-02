import { getLocale, experimentalStaticLocale } from "../runtime.js"

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} Integrations_Agent_Add_To_ClaudeInputs */
/** @typedef {{}} Integrations_Agent_ChatgptInputs */
/** @typedef {{}} Integrations_Agent_Claude_AppInputs */
/** @typedef {{}} Integrations_Agent_Claude_CodeInputs */
/** @typedef {{}} Integrations_Agent_Claude_DesktopInputs */
/** @typedef {{}} Integrations_Agent_ClientsInputs */
/** @typedef {{}} Integrations_Agent_CloudflareInputs */
/** @typedef {{}} Integrations_Agent_CodexInputs */
/** @typedef {{}} Integrations_Agent_CopiedInputs */
/** @typedef {{}} Integrations_Agent_Copy_AddressInputs */
/** @typedef {{}} Integrations_Agent_Copy_ConfigInputs */
/** @typedef {{}} Integrations_Agent_Copy_FailedInputs */
/** @typedef {{}} Integrations_Agent_CursorInputs */
/** @typedef {{}} Integrations_Agent_GeminiInputs */
/** @typedef {{}} Integrations_Agent_GrokInputs */
/** @typedef {{}} Integrations_Agent_Grok_AppInputs */
/** @typedef {{}} Integrations_Agent_HermesInputs */
/** @typedef {{}} Integrations_Agent_Hint_ChatgptInputs */
/** @typedef {{}} Integrations_Agent_Hint_Claude_AppInputs */
/** @typedef {{}} Integrations_Agent_Hint_Claude_CodeInputs */
/** @typedef {{}} Integrations_Agent_Hint_Claude_DesktopInputs */
/** @typedef {{}} Integrations_Agent_Hint_CodexInputs */
/** @typedef {{}} Integrations_Agent_Hint_CursorInputs */
/** @typedef {{}} Integrations_Agent_Hint_GeminiInputs */
/** @typedef {{}} Integrations_Agent_Hint_GrokInputs */
/** @typedef {{}} Integrations_Agent_Hint_Grok_AppInputs */
/** @typedef {{}} Integrations_Agent_Hint_HermesInputs */
/** @typedef {{}} Integrations_Agent_PlaceholderInputs */
/** @typedef {{}} Integrations_Agent_Sign_InInputs */
/** @typedef {{}} Integrations_Agent_Sign_In_CloudflareInputs */
/** @typedef {{}} Integrations_Agent_UploadInputs */
/** @typedef {{}} Integrations_Api_Keys_AccessInputs */
/** @typedef {{}} Integrations_Api_Keys_Access_BrandsInputs */
/** @typedef {{}} Integrations_Api_Keys_Access_ChannelsInputs */
/** @typedef {{}} Integrations_Api_Keys_Access_EmptyInputs */
/** @typedef {{}} Integrations_Api_Keys_Access_InvalidInputs */
/** @typedef {{}} Integrations_Api_Keys_Access_No_BrandsInputs */
/** @typedef {{}} Integrations_Api_Keys_Access_No_ChannelsInputs */
/** @typedef {{}} Integrations_Api_Keys_Access_Not_RestrictedInputs */
/** @typedef {{}} Integrations_Api_Keys_Access_RestrictedInputs */
/** @typedef {{}} Integrations_Api_Keys_Access_WorkspaceInputs */
/** @typedef {{}} Integrations_Api_Keys_AddInputs */
/** @typedef {{ count: NonNullable<unknown> }} Integrations_Api_Keys_Brand_CountInputs */
/** @typedef {{ name: NonNullable<unknown> }} Integrations_Api_Keys_ByInputs */
/** @typedef {{}} Integrations_Api_Keys_By_MemberInputs */
/** @typedef {{}} Integrations_Api_Keys_By_YouInputs */
/** @typedef {{}} Integrations_Api_Keys_CancelInputs */
/** @typedef {{ count: NonNullable<unknown> }} Integrations_Api_Keys_Channel_CountInputs */
/** @typedef {{}} Integrations_Api_Keys_CopiedInputs */
/** @typedef {{}} Integrations_Api_Keys_CopyInputs */
/** @typedef {{}} Integrations_Api_Keys_Copy_FailedInputs */
/** @typedef {{}} Integrations_Api_Keys_CreateInputs */
/** @typedef {{}} Integrations_Api_Keys_CreatedInputs */
/** @typedef {{ time: NonNullable<unknown> }} Integrations_Api_Keys_Created_AtInputs */
/** @typedef {{}} Integrations_Api_Keys_EmptyInputs */
/** @typedef {{ time: NonNullable<unknown> }} Integrations_Api_Keys_Expired_AtInputs */
/** @typedef {{ time: NonNullable<unknown> }} Integrations_Api_Keys_ExpiresInputs */
/** @typedef {{}} Integrations_Api_Keys_ExpiryInputs */
/** @typedef {{}} Integrations_Api_Keys_Expiry_HintInputs */
/** @typedef {{}} Integrations_Api_Keys_Expiry_In_PastInputs */
/** @typedef {{}} Integrations_Api_Keys_IntroInputs */
/** @typedef {{}} Integrations_Api_Keys_KeepInputs */
/** @typedef {{}} Integrations_Api_Keys_Mcp_HintInputs */
/** @typedef {{}} Integrations_Api_Keys_Mcp_TitleInputs */
/** @typedef {{}} Integrations_Api_Keys_MoreInputs */
/** @typedef {{}} Integrations_Api_Keys_NameInputs */
/** @typedef {{}} Integrations_Api_Keys_Name_HintInputs */
/** @typedef {{ max: NonNullable<unknown> }} Integrations_Api_Keys_Name_InvalidInputs */
/** @typedef {{}} Integrations_Api_Keys_Never_ExpiresInputs */
/** @typedef {{ prefix: NonNullable<unknown> }} Integrations_Api_Keys_PrefixInputs */
/** @typedef {{ count: NonNullable<unknown> }} Integrations_Api_Keys_RateInputs */
/** @typedef {{ count: NonNullable<unknown> }} Integrations_Api_Keys_Rate_DefaultInputs */
/** @typedef {{}} Integrations_Api_Keys_Rate_LimitInputs */
/** @typedef {{ max: NonNullable<unknown>, count: NonNullable<unknown> }} Integrations_Api_Keys_Rate_Limit_HintInputs */
/** @typedef {{ max: NonNullable<unknown> }} Integrations_Api_Keys_Rate_Limit_InvalidInputs */
/** @typedef {{ reach: NonNullable<unknown> }} Integrations_Api_Keys_RestrictedInputs */
/** @typedef {{}} Integrations_Api_Keys_Restricted_NothingInputs */
/** @typedef {{}} Integrations_Api_Keys_RevokeInputs */
/** @typedef {{}} Integrations_Api_Keys_Revoke_BodyInputs */
/** @typedef {{ name: NonNullable<unknown> }} Integrations_Api_Keys_Revoke_NamedInputs */
/** @typedef {{}} Integrations_Api_Keys_Revoke_TitleInputs */
/** @typedef {{}} Integrations_Api_Keys_RevokedInputs */
/** @typedef {{ time: NonNullable<unknown> }} Integrations_Api_Keys_Revoked_AtInputs */
/** @typedef {{}} Integrations_Api_Keys_Scope_Ai_GenerateInputs */
/** @typedef {{}} Integrations_Api_Keys_Scope_Analytics_ReadInputs */
/** @typedef {{}} Integrations_Api_Keys_Scope_Audit_ReadInputs */
/** @typedef {{}} Integrations_Api_Keys_Scope_Brands_ReadInputs */
/** @typedef {{}} Integrations_Api_Keys_Scope_Channels_ReadInputs */
/** @typedef {{}} Integrations_Api_Keys_Scope_Comments_ReadInputs */
/** @typedef {{}} Integrations_Api_Keys_Scope_Comments_WriteInputs */
/** @typedef {{}} Integrations_Api_Keys_Scope_Groups_ReadInputs */
/** @typedef {{}} Integrations_Api_Keys_Scope_Media_ReadInputs */
/** @typedef {{}} Integrations_Api_Keys_Scope_Media_WriteInputs */
/** @typedef {{}} Integrations_Api_Keys_Scope_Posts_CancelInputs */
/** @typedef {{}} Integrations_Api_Keys_Scope_Posts_DraftInputs */
/** @typedef {{}} Integrations_Api_Keys_Scope_Posts_ReadInputs */
/** @typedef {{}} Integrations_Api_Keys_Scope_Posts_ScheduleInputs */
/** @typedef {{}} Integrations_Api_Keys_Scope_Posts_SubmitInputs */
/** @typedef {{}} Integrations_Api_Keys_ScopesInputs */
/** @typedef {{}} Integrations_Api_Keys_Scopes_HintInputs */
/** @typedef {{}} Integrations_Api_Keys_Scopes_InvalidInputs */
/** @typedef {{}} Integrations_Api_Keys_Status_ActiveInputs */
/** @typedef {{}} Integrations_Api_Keys_Status_ExpiredInputs */
/** @typedef {{}} Integrations_Api_Keys_Status_PausedInputs */
/** @typedef {{}} Integrations_Api_Keys_Status_RevokedInputs */
/** @typedef {{}} Integrations_Api_Keys_TitleInputs */
/** @typedef {{}} Integrations_Api_Keys_Token_OnceInputs */
/** @typedef {{}} Integrations_Api_Keys_Token_TitleInputs */
/** @typedef {{}} Integrations_Api_Keys_Token_UseInputs */
/** @typedef {{}} Integrations_Api_Keys_Whole_WorkspaceInputs */
/** @typedef {{ name: NonNullable<unknown> }} Integrations_Connected_ByInputs */
/** @typedef {{}} Integrations_Connected_By_MemberInputs */
/** @typedef {{}} Integrations_Connected_By_YouInputs */
/** @typedef {{}} Integrations_Connected_EmptyInputs */
/** @typedef {{}} Integrations_Connected_IntroInputs */
/** @typedef {{ time: NonNullable<unknown> }} Integrations_Connected_Last_UsedInputs */
/** @typedef {{}} Integrations_Connected_Revoke_BodyInputs */
/** @typedef {{ name: NonNullable<unknown> }} Integrations_Connected_Revoke_NamedInputs */
/** @typedef {{}} Integrations_Connected_Revoke_TitleInputs */
/** @typedef {{}} Integrations_Connected_RevokedInputs */
/** @typedef {{ time: NonNullable<unknown> }} Integrations_Connected_SinceInputs */
/** @typedef {{}} Integrations_Connected_TitleInputs */
/** @typedef {{}} Integrations_Consent_AllowInputs */
/** @typedef {{}} Integrations_Consent_DenyInputs */
/** @typedef {{}} Integrations_Consent_Error_Client_DocumentInputs */
/** @typedef {{}} Integrations_Consent_Error_FailedInputs */
/** @typedef {{}} Integrations_Consent_Error_ForbiddenInputs */
/** @typedef {{}} Integrations_Consent_Error_MissingInputs */
/** @typedef {{}} Integrations_Consent_Error_RedirectInputs */
/** @typedef {{}} Integrations_Consent_Error_ResourceInputs */
/** @typedef {{}} Integrations_Consent_Error_TitleInputs */
/** @typedef {{}} Integrations_Consent_Error_Unknown_ClientInputs */
/** @typedef {{}} Integrations_Consent_HomeInputs */
/** @typedef {{ client: NonNullable<unknown>, workspace: NonNullable<unknown> }} Integrations_Consent_IntroInputs */
/** @typedef {{}} Integrations_Consent_LeavingInputs */
/** @typedef {{ host: NonNullable<unknown> }} Integrations_Consent_LoopbackInputs */
/** @typedef {{ host: NonNullable<unknown> }} Integrations_Consent_RedirectInputs */
/** @typedef {{}} Integrations_Consent_ScopesInputs */
/** @typedef {{}} Integrations_Consent_Scopes_HintInputs */
/** @typedef {{ client: NonNullable<unknown> }} Integrations_Consent_TitleInputs */
/** @typedef {{}} Integrations_Consent_UnverifiedInputs */
/** @typedef {{ host: NonNullable<unknown> }} Integrations_Consent_VerifiedInputs */
/** @typedef {{ list: NonNullable<unknown>, part: NonNullable<unknown> }} Integrations_Detail_JoinInputs */
/** @typedef {{}} Integrations_Paused_AgentInputs */
/** @typedef {{}} Integrations_Paused_Agent_FirstInputs */
/** @typedef {{}} Integrations_Paused_ConfirmInputs */
/** @typedef {{ name: NonNullable<unknown> }} Integrations_Paused_Confirm_NamedInputs */
/** @typedef {{}} Integrations_Paused_ConfirmedInputs */
/** @typedef {{}} Integrations_Paused_EndedInputs */
/** @typedef {{}} Integrations_Paused_GranterInputs */
/** @typedef {{}} Integrations_Paused_KeyInputs */
/** @typedef {{}} Integrations_Paused_More_ApprovalsInputs */
/** @typedef {{}} Integrations_Paused_Needs_ConsentInputs */
/** @typedef {{}} Integrations_Paused_Not_ApproverInputs */
/** @typedef {{}} Integrations_Paused_Self_ApprovalInputs */
/** @typedef {{}} Integrations_Read_OnlyInputs */
/** @typedef {{}} Integrations_Review_AskInputs */
/** @typedef {{}} Integrations_Review_BodyInputs */
/** @typedef {{}} Integrations_Review_ContinueInputs */
/** @typedef {{}} Integrations_Review_EmptyInputs */
/** @typedef {{}} Integrations_Review_Keep_AgentInputs */
/** @typedef {{}} Integrations_Review_Kind_AgentInputs */
/** @typedef {{}} Integrations_Review_MineInputs */
/** @typedef {{}} Integrations_Review_NewInputs */
/** @typedef {{}} Integrations_Review_Revoke_AgentInputs */
/** @typedef {{ time: NonNullable<unknown> }} Integrations_Review_SinceInputs */
/** @typedef {{}} Integrations_Review_TitleInputs */
/** @typedef {{ host: NonNullable<unknown> }} Integrations_Review_Went_ToInputs */
/** @typedef {{}} Integrations_Secret_DoneInputs */
/** @typedef {{}} Integrations_Standing_CapInputs */
/** @typedef {{}} Integrations_Standing_Cap_InvalidInputs */
/** @typedef {{}} Integrations_Standing_ChannelInputs */
/** @typedef {{}} Integrations_Standing_Channel_MissingInputs */
/** @typedef {{}} Integrations_Standing_ChooseInputs */
/** @typedef {{}} Integrations_Standing_Date_FarInputs */
/** @typedef {{}} Integrations_Standing_Date_PastInputs */
/** @typedef {{}} Integrations_Standing_DuplicateInputs */
/** @typedef {{}} Integrations_Standing_EndsInputs */
/** @typedef {{}} Integrations_Standing_ExplanationInputs */
/** @typedef {{}} Integrations_Standing_GrantInputs */
/** @typedef {{}} Integrations_Standing_GrantedInputs */
/** @typedef {{}} Integrations_Standing_PasswordInputs */
/** @typedef {{}} Integrations_Standing_PolicyInputs */
/** @typedef {{}} Integrations_Standing_SubmitInputs */
/** @typedef {{}} Integrations_Webhooks_AddInputs */
/** @typedef {{ count: NonNullable<unknown> }} Integrations_Webhooks_AttemptsInputs */
/** @typedef {{}} Integrations_Webhooks_CancelInputs */
/** @typedef {{}} Integrations_Webhooks_CloseInputs */
/** @typedef {{}} Integrations_Webhooks_ConfirmedInputs */
/** @typedef {{}} Integrations_Webhooks_CopiedInputs */
/** @typedef {{}} Integrations_Webhooks_CopyInputs */
/** @typedef {{}} Integrations_Webhooks_Copy_FailedInputs */
/** @typedef {{}} Integrations_Webhooks_DeleteInputs */
/** @typedef {{}} Integrations_Webhooks_Delete_BodyInputs */
/** @typedef {{ host: NonNullable<unknown> }} Integrations_Webhooks_Delete_NamedInputs */
/** @typedef {{}} Integrations_Webhooks_Delete_TitleInputs */
/** @typedef {{}} Integrations_Webhooks_DeletedInputs */
/** @typedef {{}} Integrations_Webhooks_DeliveriesInputs */
/** @typedef {{}} Integrations_Webhooks_Deliveries_EmptyInputs */
/** @typedef {{}} Integrations_Webhooks_Deliveries_MoreInputs */
/** @typedef {{ host: NonNullable<unknown> }} Integrations_Webhooks_Deliveries_NamedInputs */
/** @typedef {{}} Integrations_Webhooks_EditInputs */
/** @typedef {{ host: NonNullable<unknown> }} Integrations_Webhooks_Edit_NamedInputs */
/** @typedef {{}} Integrations_Webhooks_Edit_TitleInputs */
/** @typedef {{}} Integrations_Webhooks_EmptyInputs */
/** @typedef {{ host: NonNullable<unknown> }} Integrations_Webhooks_Enabled_NamedInputs */
/** @typedef {{}} Integrations_Webhooks_Error_BlockedInputs */
/** @typedef {{}} Integrations_Webhooks_Error_DisabledInputs */
/** @typedef {{}} Integrations_Webhooks_Error_DnsInputs */
/** @typedef {{}} Integrations_Webhooks_Error_GenericInputs */
/** @typedef {{}} Integrations_Webhooks_Error_InternalInputs */
/** @typedef {{}} Integrations_Webhooks_Error_InterruptedInputs */
/** @typedef {{}} Integrations_Webhooks_Error_NetworkInputs */
/** @typedef {{}} Integrations_Webhooks_Error_PrivateInputs */
/** @typedef {{}} Integrations_Webhooks_Error_RedirectInputs */
/** @typedef {{}} Integrations_Webhooks_Error_TimeoutInputs */
/** @typedef {{}} Integrations_Webhooks_Error_Too_LargeInputs */
/** @typedef {{}} Integrations_Webhooks_Event_Channel_ExpiringInputs */
/** @typedef {{}} Integrations_Webhooks_Event_Channel_Needs_ReauthInputs */
/** @typedef {{}} Integrations_Webhooks_Event_Channel_ReconnectedInputs */
/** @typedef {{}} Integrations_Webhooks_Event_Destination_Awaiting_ManualInputs */
/** @typedef {{}} Integrations_Webhooks_Event_Destination_BlockedInputs */
/** @typedef {{}} Integrations_Webhooks_Event_Destination_FailedInputs */
/** @typedef {{}} Integrations_Webhooks_Event_Destination_PublishedInputs */
/** @typedef {{}} Integrations_Webhooks_Event_Destination_UnconfirmedInputs */
/** @typedef {{}} Integrations_Webhooks_Event_Post_Approval_RequestedInputs */
/** @typedef {{}} Integrations_Webhooks_Event_Post_ApprovedInputs */
/** @typedef {{}} Integrations_Webhooks_Event_Post_CompletedInputs */
/** @typedef {{}} Integrations_Webhooks_Event_Post_RejectedInputs */
/** @typedef {{}} Integrations_Webhooks_Event_Provider_App_MisconfiguredInputs */
/** @typedef {{}} Integrations_Webhooks_Event_Webhook_TestInputs */
/** @typedef {{}} Integrations_Webhooks_EventsInputs */
/** @typedef {{}} Integrations_Webhooks_FailingInputs */
/** @typedef {{ time: NonNullable<unknown> }} Integrations_Webhooks_Failing_SinceInputs */
/** @typedef {{ status: NonNullable<unknown> }} Integrations_Webhooks_Http_StatusInputs */
/** @typedef {{}} Integrations_Webhooks_IntroInputs */
/** @typedef {{}} Integrations_Webhooks_Keep_EndpointInputs */
/** @typedef {{}} Integrations_Webhooks_Keep_SecretInputs */
/** @typedef {{}} Integrations_Webhooks_LimitInputs */
/** @typedef {{ time: NonNullable<unknown> }} Integrations_Webhooks_Next_AttemptInputs */
/** @typedef {{}} Integrations_Webhooks_OffInputs */
/** @typedef {{}} Integrations_Webhooks_OnInputs */
/** @typedef {{}} Integrations_Webhooks_PausedInputs */
/** @typedef {{}} Integrations_Webhooks_RotateInputs */
/** @typedef {{ count: NonNullable<unknown> }} Integrations_Webhooks_Rotate_BodyInputs */
/** @typedef {{}} Integrations_Webhooks_Rotate_ConfirmInputs */
/** @typedef {{ host: NonNullable<unknown> }} Integrations_Webhooks_Rotate_NamedInputs */
/** @typedef {{}} Integrations_Webhooks_Rotate_TitleInputs */
/** @typedef {{}} Integrations_Webhooks_SavedInputs */
/** @typedef {{}} Integrations_Webhooks_Secret_OnceInputs */
/** @typedef {{ time: NonNullable<unknown> }} Integrations_Webhooks_Secret_PreviousInputs */
/** @typedef {{}} Integrations_Webhooks_Secret_TitleInputs */
/** @typedef {{}} Integrations_Webhooks_Secret_UseInputs */
/** @typedef {{}} Integrations_Webhooks_State_DeadInputs */
/** @typedef {{}} Integrations_Webhooks_State_DeliveredInputs */
/** @typedef {{}} Integrations_Webhooks_State_DeliveringInputs */
/** @typedef {{}} Integrations_Webhooks_State_PendingInputs */
/** @typedef {{}} Integrations_Webhooks_State_Retry_WaitInputs */
/** @typedef {{}} Integrations_Webhooks_TestInputs */
/** @typedef {{}} Integrations_Webhooks_Test_DisabledInputs */
/** @typedef {{}} Integrations_Webhooks_Test_LimitInputs */
/** @typedef {{ host: NonNullable<unknown> }} Integrations_Webhooks_Test_NamedInputs */
/** @typedef {{}} Integrations_Webhooks_Test_PausedInputs */
/** @typedef {{}} Integrations_Webhooks_Test_SentInputs */
/** @typedef {{}} Integrations_Webhooks_TitleInputs */
/** @typedef {{}} Integrations_Webhooks_Turned_OffInputs */
/** @typedef {{}} Integrations_Webhooks_Turned_OnInputs */
/** @typedef {{}} Integrations_Webhooks_UrlInputs */
/** @typedef {{}} Integrations_Webhooks_Url_HintInputs */
/** @typedef {{}} Integrations_Webhooks_Url_InvalidInputs */
/** @typedef {{}} Integrations_Webhooks_Url_New_SecretInputs */
/** @typedef {{}} Integrations_Webhooks_Url_UnchangedInputs */
import * as __en from "./en.js"
import * as __sk from "./sk.js"
import * as __cs from "./cs.js"
/**
* | output |
* | --- |
* | "Add to Claude" |
*
* @param {Integrations_Agent_Add_To_ClaudeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_add_to_claude = /** @type {((inputs?: Integrations_Agent_Add_To_ClaudeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_Add_To_ClaudeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_add_to_claude(inputs)
	if (locale === "cs") return __cs.integrations_agent_add_to_claude(inputs)
	return __en.integrations_agent_add_to_claude(inputs)
});
/**
* | output |
* | --- |
* | "ChatGPT" |
*
* @param {Integrations_Agent_ChatgptInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_chatgpt = /** @type {((inputs?: Integrations_Agent_ChatgptInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_ChatgptInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_chatgpt(inputs)
	if (locale === "cs") return __cs.integrations_agent_chatgpt(inputs)
	return __en.integrations_agent_chatgpt(inputs)
});
/**
* | output |
* | --- |
* | "Claude app" |
*
* @param {Integrations_Agent_Claude_AppInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_claude_app = /** @type {((inputs?: Integrations_Agent_Claude_AppInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_Claude_AppInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_claude_app(inputs)
	if (locale === "cs") return __cs.integrations_agent_claude_app(inputs)
	return __en.integrations_agent_claude_app(inputs)
});
/**
* | output |
* | --- |
* | "Claude Code" |
*
* @param {Integrations_Agent_Claude_CodeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_claude_code = /** @type {((inputs?: Integrations_Agent_Claude_CodeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_Claude_CodeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_claude_code(inputs)
	if (locale === "cs") return __cs.integrations_agent_claude_code(inputs)
	return __en.integrations_agent_claude_code(inputs)
});
/**
* | output |
* | --- |
* | "Claude Desktop with a key" |
*
* @param {Integrations_Agent_Claude_DesktopInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_claude_desktop = /** @type {((inputs?: Integrations_Agent_Claude_DesktopInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_Claude_DesktopInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_claude_desktop(inputs)
	if (locale === "cs") return __cs.integrations_agent_claude_desktop(inputs)
	return __en.integrations_agent_claude_desktop(inputs)
});
/**
* | output |
* | --- |
* | "Agent client" |
*
* @param {Integrations_Agent_ClientsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_clients = /** @type {((inputs?: Integrations_Agent_ClientsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_ClientsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_clients(inputs)
	if (locale === "cs") return __cs.integrations_agent_clients(inputs)
	return __en.integrations_agent_clients(inputs)
});
/**
* | output |
* | --- |
* | "My server is behind Cloudflare Access" |
*
* @param {Integrations_Agent_CloudflareInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_cloudflare = /** @type {((inputs?: Integrations_Agent_CloudflareInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_CloudflareInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_cloudflare(inputs)
	if (locale === "cs") return __cs.integrations_agent_cloudflare(inputs)
	return __en.integrations_agent_cloudflare(inputs)
});
/**
* | output |
* | --- |
* | "Codex" |
*
* @param {Integrations_Agent_CodexInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_codex = /** @type {((inputs?: Integrations_Agent_CodexInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_CodexInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_codex(inputs)
	if (locale === "cs") return __cs.integrations_agent_codex(inputs)
	return __en.integrations_agent_codex(inputs)
});
/**
* | output |
* | --- |
* | "Copied." |
*
* @param {Integrations_Agent_CopiedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_copied = /** @type {((inputs?: Integrations_Agent_CopiedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_CopiedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_copied(inputs)
	if (locale === "cs") return __cs.integrations_agent_copied(inputs)
	return __en.integrations_agent_copied(inputs)
});
/**
* | output |
* | --- |
* | "Copy address" |
*
* @param {Integrations_Agent_Copy_AddressInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_copy_address = /** @type {((inputs?: Integrations_Agent_Copy_AddressInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_Copy_AddressInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_copy_address(inputs)
	if (locale === "cs") return __cs.integrations_agent_copy_address(inputs)
	return __en.integrations_agent_copy_address(inputs)
});
/**
* | output |
* | --- |
* | "Copy configuration" |
*
* @param {Integrations_Agent_Copy_ConfigInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_copy_config = /** @type {((inputs?: Integrations_Agent_Copy_ConfigInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_Copy_ConfigInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_copy_config(inputs)
	if (locale === "cs") return __cs.integrations_agent_copy_config(inputs)
	return __en.integrations_agent_copy_config(inputs)
});
/**
* | output |
* | --- |
* | "Couldn't copy. Select the text and copy it yourself." |
*
* @param {Integrations_Agent_Copy_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_copy_failed = /** @type {((inputs?: Integrations_Agent_Copy_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_Copy_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_copy_failed(inputs)
	if (locale === "cs") return __cs.integrations_agent_copy_failed(inputs)
	return __en.integrations_agent_copy_failed(inputs)
});
/**
* | output |
* | --- |
* | "Cursor and other clients" |
*
* @param {Integrations_Agent_CursorInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_cursor = /** @type {((inputs?: Integrations_Agent_CursorInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_CursorInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_cursor(inputs)
	if (locale === "cs") return __cs.integrations_agent_cursor(inputs)
	return __en.integrations_agent_cursor(inputs)
});
/**
* | output |
* | --- |
* | "Gemini app" |
*
* @param {Integrations_Agent_GeminiInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_gemini = /** @type {((inputs?: Integrations_Agent_GeminiInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_GeminiInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_gemini(inputs)
	if (locale === "cs") return __cs.integrations_agent_gemini(inputs)
	return __en.integrations_agent_gemini(inputs)
});
/**
* | output |
* | --- |
* | "Grok (xAI API)" |
*
* @param {Integrations_Agent_GrokInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_grok = /** @type {((inputs?: Integrations_Agent_GrokInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_GrokInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_grok(inputs)
	if (locale === "cs") return __cs.integrations_agent_grok(inputs)
	return __en.integrations_agent_grok(inputs)
});
/**
* | output |
* | --- |
* | "Grok app" |
*
* @param {Integrations_Agent_Grok_AppInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_grok_app = /** @type {((inputs?: Integrations_Agent_Grok_AppInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_Grok_AppInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_grok_app(inputs)
	if (locale === "cs") return __cs.integrations_agent_grok_app(inputs)
	return __en.integrations_agent_grok_app(inputs)
});
/**
* | output |
* | --- |
* | "Hermes Agent" |
*
* @param {Integrations_Agent_HermesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_hermes = /** @type {((inputs?: Integrations_Agent_HermesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_HermesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_hermes(inputs)
	if (locale === "cs") return __cs.integrations_agent_hermes(inputs)
	return __en.integrations_agent_hermes(inputs)
});
/**
* | output |
* | --- |
* | "On chatgpt.com/plugins, select +, then Add custom MCP server. Paste this address as the Server URL, choose OAuth and select Create as a plugin. When you inst..." |
*
* @param {Integrations_Agent_Hint_ChatgptInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_hint_chatgpt = /** @type {((inputs?: Integrations_Agent_Hint_ChatgptInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_Hint_ChatgptInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_hint_chatgpt(inputs)
	if (locale === "cs") return __cs.integrations_agent_hint_chatgpt(inputs)
	return __en.integrations_agent_hint_chatgpt(inputs)
});
/**
* | output |
* | --- |
* | "Add to Claude opens Claude with the name and this address filled in. Check them and add the connector. If Claude asks how to sign in, choose OAuth or Sign in..." |
*
* @param {Integrations_Agent_Hint_Claude_AppInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_hint_claude_app = /** @type {((inputs?: Integrations_Agent_Hint_Claude_AppInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_Hint_Claude_AppInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_hint_claude_app(inputs)
	if (locale === "cs") return __cs.integrations_agent_hint_claude_app(inputs)
	return __en.integrations_agent_hint_claude_app(inputs)
});
/**
* | output |
* | --- |
* | "Run this in a terminal. It adds Kronaut to Claude Code in the current project." |
*
* @param {Integrations_Agent_Hint_Claude_CodeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_hint_claude_code = /** @type {((inputs?: Integrations_Agent_Hint_Claude_CodeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_Hint_Claude_CodeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_hint_claude_code(inputs)
	if (locale === "cs") return __cs.integrations_agent_hint_claude_code(inputs)
	return __en.integrations_agent_hint_claude_code(inputs)
});
/**
* | output |
* | --- |
* | "Put this in claude_desktop_config.json (in Claude Desktop: Settings → Developer → Edit Config) and restart Claude. It runs mcp-remote with npx, so it needs N..." |
*
* @param {Integrations_Agent_Hint_Claude_DesktopInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_hint_claude_desktop = /** @type {((inputs?: Integrations_Agent_Hint_Claude_DesktopInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_Hint_Claude_DesktopInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_hint_claude_desktop(inputs)
	if (locale === "cs") return __cs.integrations_agent_hint_claude_desktop(inputs)
	return __en.integrations_agent_hint_claude_desktop(inputs)
});
/**
* | output |
* | --- |
* | "Add this to ~/.codex/config.toml and set KRONAUT_API_KEY to your API key in the shell that starts Codex. With Cloudflare Access, also set CF_ACCESS_CLIENT_ID..." |
*
* @param {Integrations_Agent_Hint_CodexInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_hint_codex = /** @type {((inputs?: Integrations_Agent_Hint_CodexInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_Hint_CodexInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_hint_codex(inputs)
	if (locale === "cs") return __cs.integrations_agent_hint_codex(inputs)
	return __en.integrations_agent_hint_codex(inputs)
});
/**
* | output |
* | --- |
* | "In Cursor, save this as .cursor/mcp.json in your project or as ~/.cursor/mcp.json. Other clients that read MCP JSON take the same url and headers." |
*
* @param {Integrations_Agent_Hint_CursorInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_hint_cursor = /** @type {((inputs?: Integrations_Agent_Hint_CursorInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_Hint_CursorInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_hint_cursor(inputs)
	if (locale === "cs") return __cs.integrations_agent_hint_cursor(inputs)
	return __en.integrations_agent_hint_cursor(inputs)
});
/**
* | output |
* | --- |
* | "On gemini.google.com, open Settings → Connected Apps, select Add a custom app and paste this address. Gemini then sends you here to choose what it may do. Ge..." |
*
* @param {Integrations_Agent_Hint_GeminiInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_hint_gemini = /** @type {((inputs?: Integrations_Agent_Hint_GeminiInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_Hint_GeminiInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_hint_gemini(inputs)
	if (locale === "cs") return __cs.integrations_agent_hint_gemini(inputs)
	return __en.integrations_agent_hint_gemini(inputs)
});
/**
* | output |
* | --- |
* | "Add this to the tools list of your request to the xAI Responses API (https://api.x.ai/v1/responses). xAI calls your server from its cloud, so the address mus..." |
*
* @param {Integrations_Agent_Hint_GrokInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_hint_grok = /** @type {((inputs?: Integrations_Agent_Hint_GrokInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_Hint_GrokInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_hint_grok(inputs)
	if (locale === "cs") return __cs.integrations_agent_hint_grok(inputs)
	return __en.integrations_agent_hint_grok(inputs)
});
/**
* | output |
* | --- |
* | "On grok.com/connectors, select New Connector, then Custom, and paste this address. Grok then sends you here to choose what it may do." |
*
* @param {Integrations_Agent_Hint_Grok_AppInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_hint_grok_app = /** @type {((inputs?: Integrations_Agent_Hint_Grok_AppInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_Hint_Grok_AppInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_hint_grok_app(inputs)
	if (locale === "cs") return __cs.integrations_agent_hint_grok_app(inputs)
	return __en.integrations_agent_hint_grok_app(inputs)
});
/**
* | output |
* | --- |
* | "Add this to ~/.hermes/config.yaml and put KRONAUT_API_KEY=<your API key> in ~/.hermes/.env. With Cloudflare Access, also put CF_ACCESS_CLIENT_ID and CF_ACCES..." |
*
* @param {Integrations_Agent_Hint_HermesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_hint_hermes = /** @type {((inputs?: Integrations_Agent_Hint_HermesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_Hint_HermesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_hint_hermes(inputs)
	if (locale === "cs") return __cs.integrations_agent_hint_hermes(inputs)
	return __en.integrations_agent_hint_hermes(inputs)
});
/**
* | output |
* | --- |
* | "Replace <your API key> with a key from the list above. A key is shown only once, when you create it." |
*
* @param {Integrations_Agent_PlaceholderInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_placeholder = /** @type {((inputs?: Integrations_Agent_PlaceholderInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_PlaceholderInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_placeholder(inputs)
	if (locale === "cs") return __cs.integrations_agent_placeholder(inputs)
	return __en.integrations_agent_placeholder(inputs)
});
/**
* | output |
* | --- |
* | "No API key needed: an owner or admin signs in here, ticks what the app may do and allows it. The app then shows under Connected agents, where you can revoke ..." |
*
* @param {Integrations_Agent_Sign_InInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_sign_in = /** @type {((inputs?: Integrations_Agent_Sign_InInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_Sign_InInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_sign_in(inputs)
	if (locale === "cs") return __cs.integrations_agent_sign_in(inputs)
	return __en.integrations_agent_sign_in(inputs)
});
/**
* | output |
* | --- |
* | "If Cloudflare Access protects your server, apps can sign in only after the server's operator turns on ACCESS_EXEMPT_AGENT_AUTH and adds the bypass paths from..." |
*
* @param {Integrations_Agent_Sign_In_CloudflareInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_sign_in_cloudflare = /** @type {((inputs?: Integrations_Agent_Sign_In_CloudflareInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_Sign_In_CloudflareInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_sign_in_cloudflare(inputs)
	if (locale === "cs") return __cs.integrations_agent_sign_in_cloudflare(inputs)
	return __en.integrations_agent_sign_in_cloudflare(inputs)
});
/**
* | output |
* | --- |
* | "MCP adds media only from a link. To upload files it holds, an agent calls the REST API with the same key." |
*
* @param {Integrations_Agent_UploadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_agent_upload = /** @type {((inputs?: Integrations_Agent_UploadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Agent_UploadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_agent_upload(inputs)
	if (locale === "cs") return __cs.integrations_agent_upload(inputs)
	return __en.integrations_agent_upload(inputs)
});
/**
* | output |
* | --- |
* | "Access" |
*
* @param {Integrations_Api_Keys_AccessInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_access = /** @type {((inputs?: Integrations_Api_Keys_AccessInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_AccessInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_access(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_access(inputs)
	return __en.integrations_api_keys_access(inputs)
});
/**
* | output |
* | --- |
* | "Brands" |
*
* @param {Integrations_Api_Keys_Access_BrandsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_access_brands = /** @type {((inputs?: Integrations_Api_Keys_Access_BrandsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Access_BrandsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_access_brands(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_access_brands(inputs)
	return __en.integrations_api_keys_access_brands(inputs)
});
/**
* | output |
* | --- |
* | "Channels" |
*
* @param {Integrations_Api_Keys_Access_ChannelsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_access_channels = /** @type {((inputs?: Integrations_Api_Keys_Access_ChannelsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Access_ChannelsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_access_channels(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_access_channels(inputs)
	return __en.integrations_api_keys_access_channels(inputs)
});
/**
* | output |
* | --- |
* | "Nothing is chosen yet, so this key would reach no brand and no channel." |
*
* @param {Integrations_Api_Keys_Access_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_access_empty = /** @type {((inputs?: Integrations_Api_Keys_Access_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Access_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_access_empty(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_access_empty(inputs)
	return __en.integrations_api_keys_access_empty(inputs)
});
/**
* | output |
* | --- |
* | "One of the chosen brands or channels no longer exists. Reload the page and choose again." |
*
* @param {Integrations_Api_Keys_Access_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_access_invalid = /** @type {((inputs?: Integrations_Api_Keys_Access_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Access_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_access_invalid(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_access_invalid(inputs)
	return __en.integrations_api_keys_access_invalid(inputs)
});
/**
* | output |
* | --- |
* | "This workspace has no brands." |
*
* @param {Integrations_Api_Keys_Access_No_BrandsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_access_no_brands = /** @type {((inputs?: Integrations_Api_Keys_Access_No_BrandsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Access_No_BrandsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_access_no_brands(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_access_no_brands(inputs)
	return __en.integrations_api_keys_access_no_brands(inputs)
});
/**
* | output |
* | --- |
* | "This workspace has no channels." |
*
* @param {Integrations_Api_Keys_Access_No_ChannelsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_access_no_channels = /** @type {((inputs?: Integrations_Api_Keys_Access_No_ChannelsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Access_No_ChannelsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_access_no_channels(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_access_no_channels(inputs)
	return __en.integrations_api_keys_access_no_channels(inputs)
});
/**
* | output |
* | --- |
* | "Brands and channels apply only to a key with restricted access." |
*
* @param {Integrations_Api_Keys_Access_Not_RestrictedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_access_not_restricted = /** @type {((inputs?: Integrations_Api_Keys_Access_Not_RestrictedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Access_Not_RestrictedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_access_not_restricted(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_access_not_restricted(inputs)
	return __en.integrations_api_keys_access_not_restricted(inputs)
});
/**
* | output |
* | --- |
* | "Only the brands and channels I choose" |
*
* @param {Integrations_Api_Keys_Access_RestrictedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_access_restricted = /** @type {((inputs?: Integrations_Api_Keys_Access_RestrictedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Access_RestrictedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_access_restricted(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_access_restricted(inputs)
	return __en.integrations_api_keys_access_restricted(inputs)
});
/**
* | output |
* | --- |
* | "The whole workspace" |
*
* @param {Integrations_Api_Keys_Access_WorkspaceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_access_workspace = /** @type {((inputs?: Integrations_Api_Keys_Access_WorkspaceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Access_WorkspaceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_access_workspace(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_access_workspace(inputs)
	return __en.integrations_api_keys_access_workspace(inputs)
});
/**
* | output |
* | --- |
* | "Create API key" |
*
* @param {Integrations_Api_Keys_AddInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_add = /** @type {((inputs?: Integrations_Api_Keys_AddInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_AddInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_add(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_add(inputs)
	return __en.integrations_api_keys_add(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} brand" |
* | * | "{count} brands" |
*
* @param {Integrations_Api_Keys_Brand_CountInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_brand_count = /** @type {((inputs: Integrations_Api_Keys_Brand_CountInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Brand_CountInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_brand_count(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_brand_count(inputs)
	return __en.integrations_api_keys_brand_count(inputs)
});
/**
* | output |
* | --- |
* | "Created by {name}" |
*
* @param {Integrations_Api_Keys_ByInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_by = /** @type {((inputs: Integrations_Api_Keys_ByInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_ByInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_by(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_by(inputs)
	return __en.integrations_api_keys_by(inputs)
});
/**
* | output |
* | --- |
* | "Created by a member" |
*
* @param {Integrations_Api_Keys_By_MemberInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_by_member = /** @type {((inputs?: Integrations_Api_Keys_By_MemberInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_By_MemberInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_by_member(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_by_member(inputs)
	return __en.integrations_api_keys_by_member(inputs)
});
/**
* | output |
* | --- |
* | "Created by you" |
*
* @param {Integrations_Api_Keys_By_YouInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_by_you = /** @type {((inputs?: Integrations_Api_Keys_By_YouInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_By_YouInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_by_you(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_by_you(inputs)
	return __en.integrations_api_keys_by_you(inputs)
});
/**
* | output |
* | --- |
* | "Cancel" |
*
* @param {Integrations_Api_Keys_CancelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_cancel = /** @type {((inputs?: Integrations_Api_Keys_CancelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_CancelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_cancel(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_cancel(inputs)
	return __en.integrations_api_keys_cancel(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} channel" |
* | * | "{count} channels" |
*
* @param {Integrations_Api_Keys_Channel_CountInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_channel_count = /** @type {((inputs: Integrations_Api_Keys_Channel_CountInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Channel_CountInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_channel_count(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_channel_count(inputs)
	return __en.integrations_api_keys_channel_count(inputs)
});
/**
* | output |
* | --- |
* | "Key copied" |
*
* @param {Integrations_Api_Keys_CopiedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_copied = /** @type {((inputs?: Integrations_Api_Keys_CopiedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_CopiedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_copied(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_copied(inputs)
	return __en.integrations_api_keys_copied(inputs)
});
/**
* | output |
* | --- |
* | "Copy key" |
*
* @param {Integrations_Api_Keys_CopyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_copy = /** @type {((inputs?: Integrations_Api_Keys_CopyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_CopyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_copy(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_copy(inputs)
	return __en.integrations_api_keys_copy(inputs)
});
/**
* | output |
* | --- |
* | "Couldn't copy. Select the key and copy it yourself." |
*
* @param {Integrations_Api_Keys_Copy_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_copy_failed = /** @type {((inputs?: Integrations_Api_Keys_Copy_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Copy_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_copy_failed(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_copy_failed(inputs)
	return __en.integrations_api_keys_copy_failed(inputs)
});
/**
* | output |
* | --- |
* | "Create key" |
*
* @param {Integrations_Api_Keys_CreateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_create = /** @type {((inputs?: Integrations_Api_Keys_CreateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_CreateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_create(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_create(inputs)
	return __en.integrations_api_keys_create(inputs)
});
/**
* | output |
* | --- |
* | "API key created" |
*
* @param {Integrations_Api_Keys_CreatedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_created = /** @type {((inputs?: Integrations_Api_Keys_CreatedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_CreatedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_created(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_created(inputs)
	return __en.integrations_api_keys_created(inputs)
});
/**
* | output |
* | --- |
* | "Created {time}" |
*
* @param {Integrations_Api_Keys_Created_AtInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_created_at = /** @type {((inputs: Integrations_Api_Keys_Created_AtInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Created_AtInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_created_at(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_created_at(inputs)
	return __en.integrations_api_keys_created_at(inputs)
});
/**
* | output |
* | --- |
* | "No API keys yet." |
*
* @param {Integrations_Api_Keys_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_empty = /** @type {((inputs?: Integrations_Api_Keys_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_empty(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_empty(inputs)
	return __en.integrations_api_keys_empty(inputs)
});
/**
* | output |
* | --- |
* | "Expired {time}" |
*
* @param {Integrations_Api_Keys_Expired_AtInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_expired_at = /** @type {((inputs: Integrations_Api_Keys_Expired_AtInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Expired_AtInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_expired_at(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_expired_at(inputs)
	return __en.integrations_api_keys_expired_at(inputs)
});
/**
* | output |
* | --- |
* | "Expires {time}" |
*
* @param {Integrations_Api_Keys_ExpiresInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_expires = /** @type {((inputs: Integrations_Api_Keys_ExpiresInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_ExpiresInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_expires(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_expires(inputs)
	return __en.integrations_api_keys_expires(inputs)
});
/**
* | output |
* | --- |
* | "Valid until (optional)" |
*
* @param {Integrations_Api_Keys_ExpiryInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_expiry = /** @type {((inputs?: Integrations_Api_Keys_ExpiryInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_ExpiryInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_expiry(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_expiry(inputs)
	return __en.integrations_api_keys_expiry(inputs)
});
/**
* | output |
* | --- |
* | "The key stops working at the end of this day in your time zone. Leave it empty for a key that doesn't expire." |
*
* @param {Integrations_Api_Keys_Expiry_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_expiry_hint = /** @type {((inputs?: Integrations_Api_Keys_Expiry_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Expiry_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_expiry_hint(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_expiry_hint(inputs)
	return __en.integrations_api_keys_expiry_hint(inputs)
});
/**
* | output |
* | --- |
* | "Choose a day in the future." |
*
* @param {Integrations_Api_Keys_Expiry_In_PastInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_expiry_in_past = /** @type {((inputs?: Integrations_Api_Keys_Expiry_In_PastInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Expiry_In_PastInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_expiry_in_past(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_expiry_in_past(inputs)
	return __en.integrations_api_keys_expiry_in_past(inputs)
});
/**
* | output |
* | --- |
* | "API keys let your own scripts and tools use the Kronaut API for this workspace. A key can never approve posts, connect channels or change settings." |
*
* @param {Integrations_Api_Keys_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_intro = /** @type {((inputs?: Integrations_Api_Keys_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_intro(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_intro(inputs)
	return __en.integrations_api_keys_intro(inputs)
});
/**
* | output |
* | --- |
* | "Keep key" |
*
* @param {Integrations_Api_Keys_KeepInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_keep = /** @type {((inputs?: Integrations_Api_Keys_KeepInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_KeepInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_keep(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_keep(inputs)
	return __en.integrations_api_keys_keep(inputs)
});
/**
* | output |
* | --- |
* | "An agent that speaks MCP connects to this address, with one of your API keys or, for chat apps, by signing in. It works only as Kronaut's public address: if ..." |
*
* @param {Integrations_Api_Keys_Mcp_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_mcp_hint = /** @type {((inputs?: Integrations_Api_Keys_Mcp_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Mcp_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_mcp_hint(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_mcp_hint(inputs)
	return __en.integrations_api_keys_mcp_hint(inputs)
});
/**
* | output |
* | --- |
* | "Connect an agent" |
*
* @param {Integrations_Api_Keys_Mcp_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_mcp_title = /** @type {((inputs?: Integrations_Api_Keys_Mcp_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Mcp_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_mcp_title(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_mcp_title(inputs)
	return __en.integrations_api_keys_mcp_title(inputs)
});
/**
* | output |
* | --- |
* | "Load more" |
*
* @param {Integrations_Api_Keys_MoreInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_more = /** @type {((inputs?: Integrations_Api_Keys_MoreInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_MoreInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_more(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_more(inputs)
	return __en.integrations_api_keys_more(inputs)
});
/**
* | output |
* | --- |
* | "Name" |
*
* @param {Integrations_Api_Keys_NameInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_name = /** @type {((inputs?: Integrations_Api_Keys_NameInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_NameInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_name(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_name(inputs)
	return __en.integrations_api_keys_name(inputs)
});
/**
* | output |
* | --- |
* | "So you can tell your keys apart, for example the name of the tool that uses it." |
*
* @param {Integrations_Api_Keys_Name_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_name_hint = /** @type {((inputs?: Integrations_Api_Keys_Name_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Name_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_name_hint(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_name_hint(inputs)
	return __en.integrations_api_keys_name_hint(inputs)
});
/**
* | output |
* | --- |
* | "Give the key a name of 1 to {max} characters." |
*
* @param {Integrations_Api_Keys_Name_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_name_invalid = /** @type {((inputs: Integrations_Api_Keys_Name_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Name_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_name_invalid(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_name_invalid(inputs)
	return __en.integrations_api_keys_name_invalid(inputs)
});
/**
* | output |
* | --- |
* | "Doesn't expire" |
*
* @param {Integrations_Api_Keys_Never_ExpiresInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_never_expires = /** @type {((inputs?: Integrations_Api_Keys_Never_ExpiresInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Never_ExpiresInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_never_expires(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_never_expires(inputs)
	return __en.integrations_api_keys_never_expires(inputs)
});
/**
* | output |
* | --- |
* | "Starts with {prefix}" |
*
* @param {Integrations_Api_Keys_PrefixInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_prefix = /** @type {((inputs: Integrations_Api_Keys_PrefixInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_PrefixInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_prefix(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_prefix(inputs)
	return __en.integrations_api_keys_prefix(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} request a minute" |
* | * | "{count} requests a minute" |
*
* @param {Integrations_Api_Keys_RateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_rate = /** @type {((inputs: Integrations_Api_Keys_RateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_RateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_rate(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_rate(inputs)
	return __en.integrations_api_keys_rate(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} request a minute (default)" |
* | * | "{count} requests a minute (default)" |
*
* @param {Integrations_Api_Keys_Rate_DefaultInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_rate_default = /** @type {((inputs: Integrations_Api_Keys_Rate_DefaultInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Rate_DefaultInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_rate_default(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_rate_default(inputs)
	return __en.integrations_api_keys_rate_default(inputs)
});
/**
* | output |
* | --- |
* | "Requests a minute (optional)" |
*
* @param {Integrations_Api_Keys_Rate_LimitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_rate_limit = /** @type {((inputs?: Integrations_Api_Keys_Rate_LimitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Rate_LimitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_rate_limit(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_rate_limit(inputs)
	return __en.integrations_api_keys_rate_limit(inputs)
});
/**
* | output |
* | --- |
* | "From 1 to {max}. Leave it empty for the default of {count}." |
*
* @param {Integrations_Api_Keys_Rate_Limit_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_rate_limit_hint = /** @type {((inputs: Integrations_Api_Keys_Rate_Limit_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Rate_Limit_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_rate_limit_hint(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_rate_limit_hint(inputs)
	return __en.integrations_api_keys_rate_limit_hint(inputs)
});
/**
* | output |
* | --- |
* | "Enter a whole number from 1 to {max}." |
*
* @param {Integrations_Api_Keys_Rate_Limit_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_rate_limit_invalid = /** @type {((inputs: Integrations_Api_Keys_Rate_Limit_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Rate_Limit_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_rate_limit_invalid(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_rate_limit_invalid(inputs)
	return __en.integrations_api_keys_rate_limit_invalid(inputs)
});
/**
* | output |
* | --- |
* | "Restricted to {reach}" |
*
* @param {Integrations_Api_Keys_RestrictedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_restricted = /** @type {((inputs: Integrations_Api_Keys_RestrictedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_RestrictedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_restricted(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_restricted(inputs)
	return __en.integrations_api_keys_restricted(inputs)
});
/**
* | output |
* | --- |
* | "Restricted, reaches nothing" |
*
* @param {Integrations_Api_Keys_Restricted_NothingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_restricted_nothing = /** @type {((inputs?: Integrations_Api_Keys_Restricted_NothingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Restricted_NothingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_restricted_nothing(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_restricted_nothing(inputs)
	return __en.integrations_api_keys_restricted_nothing(inputs)
});
/**
* | output |
* | --- |
* | "Revoke" |
*
* @param {Integrations_Api_Keys_RevokeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_revoke = /** @type {((inputs?: Integrations_Api_Keys_RevokeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_RevokeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_revoke(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_revoke(inputs)
	return __en.integrations_api_keys_revoke(inputs)
});
/**
* | output |
* | --- |
* | "Tools that use it stop working with their next request. This can't be undone." |
*
* @param {Integrations_Api_Keys_Revoke_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_revoke_body = /** @type {((inputs?: Integrations_Api_Keys_Revoke_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Revoke_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_revoke_body(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_revoke_body(inputs)
	return __en.integrations_api_keys_revoke_body(inputs)
});
/**
* | output |
* | --- |
* | "Revoke {name}" |
*
* @param {Integrations_Api_Keys_Revoke_NamedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_revoke_named = /** @type {((inputs: Integrations_Api_Keys_Revoke_NamedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Revoke_NamedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_revoke_named(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_revoke_named(inputs)
	return __en.integrations_api_keys_revoke_named(inputs)
});
/**
* | output |
* | --- |
* | "Revoke this API key?" |
*
* @param {Integrations_Api_Keys_Revoke_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_revoke_title = /** @type {((inputs?: Integrations_Api_Keys_Revoke_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Revoke_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_revoke_title(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_revoke_title(inputs)
	return __en.integrations_api_keys_revoke_title(inputs)
});
/**
* | output |
* | --- |
* | "API key revoked" |
*
* @param {Integrations_Api_Keys_RevokedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_revoked = /** @type {((inputs?: Integrations_Api_Keys_RevokedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_RevokedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_revoked(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_revoked(inputs)
	return __en.integrations_api_keys_revoked(inputs)
});
/**
* | output |
* | --- |
* | "Revoked {time}" |
*
* @param {Integrations_Api_Keys_Revoked_AtInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_revoked_at = /** @type {((inputs: Integrations_Api_Keys_Revoked_AtInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Revoked_AtInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_revoked_at(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_revoked_at(inputs)
	return __en.integrations_api_keys_revoked_at(inputs)
});
/**
* | output |
* | --- |
* | "Write text with AI" |
*
* @param {Integrations_Api_Keys_Scope_Ai_GenerateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_scope_ai_generate = /** @type {((inputs?: Integrations_Api_Keys_Scope_Ai_GenerateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Scope_Ai_GenerateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_scope_ai_generate(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_scope_ai_generate(inputs)
	return __en.integrations_api_keys_scope_ai_generate(inputs)
});
/**
* | output |
* | --- |
* | "See analytics" |
*
* @param {Integrations_Api_Keys_Scope_Analytics_ReadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_scope_analytics_read = /** @type {((inputs?: Integrations_Api_Keys_Scope_Analytics_ReadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Scope_Analytics_ReadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_scope_analytics_read(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_scope_analytics_read(inputs)
	return __en.integrations_api_keys_scope_analytics_read(inputs)
});
/**
* | output |
* | --- |
* | "See the audit log" |
*
* @param {Integrations_Api_Keys_Scope_Audit_ReadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_scope_audit_read = /** @type {((inputs?: Integrations_Api_Keys_Scope_Audit_ReadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Scope_Audit_ReadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_scope_audit_read(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_scope_audit_read(inputs)
	return __en.integrations_api_keys_scope_audit_read(inputs)
});
/**
* | output |
* | --- |
* | "See brands" |
*
* @param {Integrations_Api_Keys_Scope_Brands_ReadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_scope_brands_read = /** @type {((inputs?: Integrations_Api_Keys_Scope_Brands_ReadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Scope_Brands_ReadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_scope_brands_read(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_scope_brands_read(inputs)
	return __en.integrations_api_keys_scope_brands_read(inputs)
});
/**
* | output |
* | --- |
* | "See channels" |
*
* @param {Integrations_Api_Keys_Scope_Channels_ReadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_scope_channels_read = /** @type {((inputs?: Integrations_Api_Keys_Scope_Channels_ReadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Scope_Channels_ReadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_scope_channels_read(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_scope_channels_read(inputs)
	return __en.integrations_api_keys_scope_channels_read(inputs)
});
/**
* | output |
* | --- |
* | "See comments" |
*
* @param {Integrations_Api_Keys_Scope_Comments_ReadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_scope_comments_read = /** @type {((inputs?: Integrations_Api_Keys_Scope_Comments_ReadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Scope_Comments_ReadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_scope_comments_read(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_scope_comments_read(inputs)
	return __en.integrations_api_keys_scope_comments_read(inputs)
});
/**
* | output |
* | --- |
* | "Write comments" |
*
* @param {Integrations_Api_Keys_Scope_Comments_WriteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_scope_comments_write = /** @type {((inputs?: Integrations_Api_Keys_Scope_Comments_WriteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Scope_Comments_WriteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_scope_comments_write(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_scope_comments_write(inputs)
	return __en.integrations_api_keys_scope_comments_write(inputs)
});
/**
* | output |
* | --- |
* | "See groups" |
*
* @param {Integrations_Api_Keys_Scope_Groups_ReadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_scope_groups_read = /** @type {((inputs?: Integrations_Api_Keys_Scope_Groups_ReadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Scope_Groups_ReadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_scope_groups_read(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_scope_groups_read(inputs)
	return __en.integrations_api_keys_scope_groups_read(inputs)
});
/**
* | output |
* | --- |
* | "See media" |
*
* @param {Integrations_Api_Keys_Scope_Media_ReadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_scope_media_read = /** @type {((inputs?: Integrations_Api_Keys_Scope_Media_ReadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Scope_Media_ReadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_scope_media_read(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_scope_media_read(inputs)
	return __en.integrations_api_keys_scope_media_read(inputs)
});
/**
* | output |
* | --- |
* | "Upload media" |
*
* @param {Integrations_Api_Keys_Scope_Media_WriteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_scope_media_write = /** @type {((inputs?: Integrations_Api_Keys_Scope_Media_WriteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Scope_Media_WriteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_scope_media_write(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_scope_media_write(inputs)
	return __en.integrations_api_keys_scope_media_write(inputs)
});
/**
* | output |
* | --- |
* | "Cancel scheduled posts" |
*
* @param {Integrations_Api_Keys_Scope_Posts_CancelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_scope_posts_cancel = /** @type {((inputs?: Integrations_Api_Keys_Scope_Posts_CancelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Scope_Posts_CancelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_scope_posts_cancel(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_scope_posts_cancel(inputs)
	return __en.integrations_api_keys_scope_posts_cancel(inputs)
});
/**
* | output |
* | --- |
* | "Create and edit drafts" |
*
* @param {Integrations_Api_Keys_Scope_Posts_DraftInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_scope_posts_draft = /** @type {((inputs?: Integrations_Api_Keys_Scope_Posts_DraftInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Scope_Posts_DraftInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_scope_posts_draft(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_scope_posts_draft(inputs)
	return __en.integrations_api_keys_scope_posts_draft(inputs)
});
/**
* | output |
* | --- |
* | "See posts" |
*
* @param {Integrations_Api_Keys_Scope_Posts_ReadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_scope_posts_read = /** @type {((inputs?: Integrations_Api_Keys_Scope_Posts_ReadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Scope_Posts_ReadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_scope_posts_read(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_scope_posts_read(inputs)
	return __en.integrations_api_keys_scope_posts_read(inputs)
});
/**
* | output |
* | --- |
* | "Schedule posts" |
*
* @param {Integrations_Api_Keys_Scope_Posts_ScheduleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_scope_posts_schedule = /** @type {((inputs?: Integrations_Api_Keys_Scope_Posts_ScheduleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Scope_Posts_ScheduleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_scope_posts_schedule(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_scope_posts_schedule(inputs)
	return __en.integrations_api_keys_scope_posts_schedule(inputs)
});
/**
* | output |
* | --- |
* | "Submit posts for approval" |
*
* @param {Integrations_Api_Keys_Scope_Posts_SubmitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_scope_posts_submit = /** @type {((inputs?: Integrations_Api_Keys_Scope_Posts_SubmitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Scope_Posts_SubmitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_scope_posts_submit(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_scope_posts_submit(inputs)
	return __en.integrations_api_keys_scope_posts_submit(inputs)
});
/**
* | output |
* | --- |
* | "What the key may do" |
*
* @param {Integrations_Api_Keys_ScopesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_scopes = /** @type {((inputs?: Integrations_Api_Keys_ScopesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_ScopesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_scopes(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_scopes(inputs)
	return __en.integrations_api_keys_scopes(inputs)
});
/**
* | output |
* | --- |
* | "A key never gets more than your own role allows." |
*
* @param {Integrations_Api_Keys_Scopes_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_scopes_hint = /** @type {((inputs?: Integrations_Api_Keys_Scopes_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Scopes_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_scopes_hint(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_scopes_hint(inputs)
	return __en.integrations_api_keys_scopes_hint(inputs)
});
/**
* | output |
* | --- |
* | "One of the chosen permissions can't be given to an API key. Reload the page and choose again." |
*
* @param {Integrations_Api_Keys_Scopes_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_scopes_invalid = /** @type {((inputs?: Integrations_Api_Keys_Scopes_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Scopes_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_scopes_invalid(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_scopes_invalid(inputs)
	return __en.integrations_api_keys_scopes_invalid(inputs)
});
/**
* | output |
* | --- |
* | "Active" |
*
* @param {Integrations_Api_Keys_Status_ActiveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_status_active = /** @type {((inputs?: Integrations_Api_Keys_Status_ActiveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Status_ActiveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_status_active(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_status_active(inputs)
	return __en.integrations_api_keys_status_active(inputs)
});
/**
* | output |
* | --- |
* | "Expired" |
*
* @param {Integrations_Api_Keys_Status_ExpiredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_status_expired = /** @type {((inputs?: Integrations_Api_Keys_Status_ExpiredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Status_ExpiredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_status_expired(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_status_expired(inputs)
	return __en.integrations_api_keys_status_expired(inputs)
});
/**
* | output |
* | --- |
* | "Paused after a restore" |
*
* @param {Integrations_Api_Keys_Status_PausedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_status_paused = /** @type {((inputs?: Integrations_Api_Keys_Status_PausedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Status_PausedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_status_paused(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_status_paused(inputs)
	return __en.integrations_api_keys_status_paused(inputs)
});
/**
* | output |
* | --- |
* | "Revoked" |
*
* @param {Integrations_Api_Keys_Status_RevokedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_status_revoked = /** @type {((inputs?: Integrations_Api_Keys_Status_RevokedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Status_RevokedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_status_revoked(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_status_revoked(inputs)
	return __en.integrations_api_keys_status_revoked(inputs)
});
/**
* | output |
* | --- |
* | "API keys" |
*
* @param {Integrations_Api_Keys_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_title = /** @type {((inputs?: Integrations_Api_Keys_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_title(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_title(inputs)
	return __en.integrations_api_keys_title(inputs)
});
/**
* | output |
* | --- |
* | "Copy this key now. You won't see it again." |
*
* @param {Integrations_Api_Keys_Token_OnceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_token_once = /** @type {((inputs?: Integrations_Api_Keys_Token_OnceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Token_OnceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_token_once(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_token_once(inputs)
	return __en.integrations_api_keys_token_once(inputs)
});
/**
* | output |
* | --- |
* | "API key" |
*
* @param {Integrations_Api_Keys_Token_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_token_title = /** @type {((inputs?: Integrations_Api_Keys_Token_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Token_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_token_title(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_token_title(inputs)
	return __en.integrations_api_keys_token_title(inputs)
});
/**
* | output |
* | --- |
* | "Send it with every request in this header:" |
*
* @param {Integrations_Api_Keys_Token_UseInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_token_use = /** @type {((inputs?: Integrations_Api_Keys_Token_UseInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Token_UseInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_token_use(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_token_use(inputs)
	return __en.integrations_api_keys_token_use(inputs)
});
/**
* | output |
* | --- |
* | "Whole workspace" |
*
* @param {Integrations_Api_Keys_Whole_WorkspaceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_api_keys_whole_workspace = /** @type {((inputs?: Integrations_Api_Keys_Whole_WorkspaceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Api_Keys_Whole_WorkspaceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_api_keys_whole_workspace(inputs)
	if (locale === "cs") return __cs.integrations_api_keys_whole_workspace(inputs)
	return __en.integrations_api_keys_whole_workspace(inputs)
});
/**
* | output |
* | --- |
* | "Connected by {name}" |
*
* @param {Integrations_Connected_ByInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_connected_by = /** @type {((inputs: Integrations_Connected_ByInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Connected_ByInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_connected_by(inputs)
	if (locale === "cs") return __cs.integrations_connected_by(inputs)
	return __en.integrations_connected_by(inputs)
});
/**
* | output |
* | --- |
* | "Connected by another member" |
*
* @param {Integrations_Connected_By_MemberInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_connected_by_member = /** @type {((inputs?: Integrations_Connected_By_MemberInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Connected_By_MemberInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_connected_by_member(inputs)
	if (locale === "cs") return __cs.integrations_connected_by_member(inputs)
	return __en.integrations_connected_by_member(inputs)
});
/**
* | output |
* | --- |
* | "Connected by you" |
*
* @param {Integrations_Connected_By_YouInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_connected_by_you = /** @type {((inputs?: Integrations_Connected_By_YouInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Connected_By_YouInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_connected_by_you(inputs)
	if (locale === "cs") return __cs.integrations_connected_by_you(inputs)
	return __en.integrations_connected_by_you(inputs)
});
/**
* | output |
* | --- |
* | "No connected agents." |
*
* @param {Integrations_Connected_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_connected_empty = /** @type {((inputs?: Integrations_Connected_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Connected_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_connected_empty(inputs)
	if (locale === "cs") return __cs.integrations_connected_empty(inputs)
	return __en.integrations_connected_empty(inputs)
});
/**
* | output |
* | --- |
* | "Agents you allowed through their own sign-in, such as chat apps. Revoking one signs it out at once." |
*
* @param {Integrations_Connected_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_connected_intro = /** @type {((inputs?: Integrations_Connected_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Connected_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_connected_intro(inputs)
	if (locale === "cs") return __cs.integrations_connected_intro(inputs)
	return __en.integrations_connected_intro(inputs)
});
/**
* | output |
* | --- |
* | "Last used {time}" |
*
* @param {Integrations_Connected_Last_UsedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_connected_last_used = /** @type {((inputs: Integrations_Connected_Last_UsedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Connected_Last_UsedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_connected_last_used(inputs)
	if (locale === "cs") return __cs.integrations_connected_last_used(inputs)
	return __en.integrations_connected_last_used(inputs)
});
/**
* | output |
* | --- |
* | "The agent loses access at once. To use it again, someone has to allow it again." |
*
* @param {Integrations_Connected_Revoke_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_connected_revoke_body = /** @type {((inputs?: Integrations_Connected_Revoke_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Connected_Revoke_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_connected_revoke_body(inputs)
	if (locale === "cs") return __cs.integrations_connected_revoke_body(inputs)
	return __en.integrations_connected_revoke_body(inputs)
});
/**
* | output |
* | --- |
* | "Revoke {name}" |
*
* @param {Integrations_Connected_Revoke_NamedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_connected_revoke_named = /** @type {((inputs: Integrations_Connected_Revoke_NamedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Connected_Revoke_NamedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_connected_revoke_named(inputs)
	if (locale === "cs") return __cs.integrations_connected_revoke_named(inputs)
	return __en.integrations_connected_revoke_named(inputs)
});
/**
* | output |
* | --- |
* | "Revoke this agent?" |
*
* @param {Integrations_Connected_Revoke_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_connected_revoke_title = /** @type {((inputs?: Integrations_Connected_Revoke_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Connected_Revoke_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_connected_revoke_title(inputs)
	if (locale === "cs") return __cs.integrations_connected_revoke_title(inputs)
	return __en.integrations_connected_revoke_title(inputs)
});
/**
* | output |
* | --- |
* | "Agent revoked" |
*
* @param {Integrations_Connected_RevokedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_connected_revoked = /** @type {((inputs?: Integrations_Connected_RevokedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Connected_RevokedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_connected_revoked(inputs)
	if (locale === "cs") return __cs.integrations_connected_revoked(inputs)
	return __en.integrations_connected_revoked(inputs)
});
/**
* | output |
* | --- |
* | "Connected {time}" |
*
* @param {Integrations_Connected_SinceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_connected_since = /** @type {((inputs: Integrations_Connected_SinceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Connected_SinceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_connected_since(inputs)
	if (locale === "cs") return __cs.integrations_connected_since(inputs)
	return __en.integrations_connected_since(inputs)
});
/**
* | output |
* | --- |
* | "Connected agents" |
*
* @param {Integrations_Connected_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_connected_title = /** @type {((inputs?: Integrations_Connected_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Connected_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_connected_title(inputs)
	if (locale === "cs") return __cs.integrations_connected_title(inputs)
	return __en.integrations_connected_title(inputs)
});
/**
* | output |
* | --- |
* | "Allow" |
*
* @param {Integrations_Consent_AllowInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_consent_allow = /** @type {((inputs?: Integrations_Consent_AllowInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Consent_AllowInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_consent_allow(inputs)
	if (locale === "cs") return __cs.integrations_consent_allow(inputs)
	return __en.integrations_consent_allow(inputs)
});
/**
* | output |
* | --- |
* | "Deny" |
*
* @param {Integrations_Consent_DenyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_consent_deny = /** @type {((inputs?: Integrations_Consent_DenyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Consent_DenyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_consent_deny(inputs)
	if (locale === "cs") return __cs.integrations_consent_deny(inputs)
	return __en.integrations_consent_deny(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut couldn't read this app's details from its website. Try again later." |
*
* @param {Integrations_Consent_Error_Client_DocumentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_consent_error_client_document = /** @type {((inputs?: Integrations_Consent_Error_Client_DocumentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Consent_Error_Client_DocumentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_consent_error_client_document(inputs)
	if (locale === "cs") return __cs.integrations_consent_error_client_document(inputs)
	return __en.integrations_consent_error_client_document(inputs)
});
/**
* | output |
* | --- |
* | "Something went wrong. Start connecting again from the app." |
*
* @param {Integrations_Consent_Error_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_consent_error_failed = /** @type {((inputs?: Integrations_Consent_Error_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Consent_Error_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_consent_error_failed(inputs)
	if (locale === "cs") return __cs.integrations_consent_error_failed(inputs)
	return __en.integrations_consent_error_failed(inputs)
});
/**
* | output |
* | --- |
* | "Only owners and admins with access to the whole workspace can connect agents." |
*
* @param {Integrations_Consent_Error_ForbiddenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_consent_error_forbidden = /** @type {((inputs?: Integrations_Consent_Error_ForbiddenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Consent_Error_ForbiddenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_consent_error_forbidden(inputs)
	if (locale === "cs") return __cs.integrations_consent_error_forbidden(inputs)
	return __en.integrations_consent_error_forbidden(inputs)
});
/**
* | output |
* | --- |
* | "The link the app opened is missing details Kronaut needs." |
*
* @param {Integrations_Consent_Error_MissingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_consent_error_missing = /** @type {((inputs?: Integrations_Consent_Error_MissingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Consent_Error_MissingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_consent_error_missing(inputs)
	if (locale === "cs") return __cs.integrations_consent_error_missing(inputs)
	return __en.integrations_consent_error_missing(inputs)
});
/**
* | output |
* | --- |
* | "The app asked to send you to an address it never registered, so Kronaut stopped here." |
*
* @param {Integrations_Consent_Error_RedirectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_consent_error_redirect = /** @type {((inputs?: Integrations_Consent_Error_RedirectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Consent_Error_RedirectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_consent_error_redirect(inputs)
	if (locale === "cs") return __cs.integrations_consent_error_redirect(inputs)
	return __en.integrations_consent_error_redirect(inputs)
});
/**
* | output |
* | --- |
* | "The app asked for a workspace address that isn't on this server." |
*
* @param {Integrations_Consent_Error_ResourceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_consent_error_resource = /** @type {((inputs?: Integrations_Consent_Error_ResourceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Consent_Error_ResourceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_consent_error_resource(inputs)
	if (locale === "cs") return __cs.integrations_consent_error_resource(inputs)
	return __en.integrations_consent_error_resource(inputs)
});
/**
* | output |
* | --- |
* | "This app can't connect" |
*
* @param {Integrations_Consent_Error_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_consent_error_title = /** @type {((inputs?: Integrations_Consent_Error_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Consent_Error_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_consent_error_title(inputs)
	if (locale === "cs") return __cs.integrations_consent_error_title(inputs)
	return __en.integrations_consent_error_title(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut doesn't know this app. Start connecting again from the app." |
*
* @param {Integrations_Consent_Error_Unknown_ClientInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_consent_error_unknown_client = /** @type {((inputs?: Integrations_Consent_Error_Unknown_ClientInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Consent_Error_Unknown_ClientInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_consent_error_unknown_client(inputs)
	if (locale === "cs") return __cs.integrations_consent_error_unknown_client(inputs)
	return __en.integrations_consent_error_unknown_client(inputs)
});
/**
* | output |
* | --- |
* | "Go to Kronaut" |
*
* @param {Integrations_Consent_HomeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_consent_home = /** @type {((inputs?: Integrations_Consent_HomeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Consent_HomeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_consent_home(inputs)
	if (locale === "cs") return __cs.integrations_consent_home(inputs)
	return __en.integrations_consent_home(inputs)
});
/**
* | output |
* | --- |
* | "{client} wants to work in the {workspace} workspace for you, with the permissions you choose below. It never gets more than your own role allows." |
*
* @param {Integrations_Consent_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_consent_intro = /** @type {((inputs: Integrations_Consent_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Consent_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_consent_intro(inputs)
	if (locale === "cs") return __cs.integrations_consent_intro(inputs)
	return __en.integrations_consent_intro(inputs)
});
/**
* | output |
* | --- |
* | "Taking you back to the app…" |
*
* @param {Integrations_Consent_LeavingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_consent_leaving = /** @type {((inputs?: Integrations_Consent_LeavingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Consent_LeavingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_consent_leaving(inputs)
	if (locale === "cs") return __cs.integrations_consent_leaving(inputs)
	return __en.integrations_consent_leaving(inputs)
});
/**
* | output |
* | --- |
* | "This app runs on this computer ({host}). Allow it only if you just started it yourself." |
*
* @param {Integrations_Consent_LoopbackInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_consent_loopback = /** @type {((inputs: Integrations_Consent_LoopbackInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Consent_LoopbackInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_consent_loopback(inputs)
	if (locale === "cs") return __cs.integrations_consent_loopback(inputs)
	return __en.integrations_consent_loopback(inputs)
});
/**
* | output |
* | --- |
* | "When you choose, you go back to {host}." |
*
* @param {Integrations_Consent_RedirectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_consent_redirect = /** @type {((inputs: Integrations_Consent_RedirectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Consent_RedirectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_consent_redirect(inputs)
	if (locale === "cs") return __cs.integrations_consent_redirect(inputs)
	return __en.integrations_consent_redirect(inputs)
});
/**
* | output |
* | --- |
* | "What it may do" |
*
* @param {Integrations_Consent_ScopesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_consent_scopes = /** @type {((inputs?: Integrations_Consent_ScopesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Consent_ScopesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_consent_scopes(inputs)
	if (locale === "cs") return __cs.integrations_consent_scopes(inputs)
	return __en.integrations_consent_scopes(inputs)
});
/**
* | output |
* | --- |
* | "Seeing posts is always included, because an agent needs it to connect." |
*
* @param {Integrations_Consent_Scopes_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_consent_scopes_hint = /** @type {((inputs?: Integrations_Consent_Scopes_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Consent_Scopes_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_consent_scopes_hint(inputs)
	if (locale === "cs") return __cs.integrations_consent_scopes_hint(inputs)
	return __en.integrations_consent_scopes_hint(inputs)
});
/**
* | output |
* | --- |
* | "Allow {client} to work in Kronaut?" |
*
* @param {Integrations_Consent_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_consent_title = /** @type {((inputs: Integrations_Consent_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Consent_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_consent_title(inputs)
	if (locale === "cs") return __cs.integrations_consent_title(inputs)
	return __en.integrations_consent_title(inputs)
});
/**
* | output |
* | --- |
* | "Not verified: Kronaut can't confirm who made this app." |
*
* @param {Integrations_Consent_UnverifiedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_consent_unverified = /** @type {((inputs?: Integrations_Consent_UnverifiedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Consent_UnverifiedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_consent_unverified(inputs)
	if (locale === "cs") return __cs.integrations_consent_unverified(inputs)
	return __en.integrations_consent_unverified(inputs)
});
/**
* | output |
* | --- |
* | "App details published at {host}" |
*
* @param {Integrations_Consent_VerifiedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_consent_verified = /** @type {((inputs: Integrations_Consent_VerifiedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Consent_VerifiedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_consent_verified(inputs)
	if (locale === "cs") return __cs.integrations_consent_verified(inputs)
	return __en.integrations_consent_verified(inputs)
});
/**
* | output |
* | --- |
* | "{list} · {part}" |
*
* @param {Integrations_Detail_JoinInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_detail_join = /** @type {((inputs: Integrations_Detail_JoinInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Detail_JoinInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_detail_join(inputs)
	if (locale === "cs") return __cs.integrations_detail_join(inputs)
	return __en.integrations_detail_join(inputs)
});
/**
* | output |
* | --- |
* | "Came back with a backup. Confirm it if you still use it, or revoke it. The app may have to sign in again." |
*
* @param {Integrations_Paused_AgentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_paused_agent = /** @type {((inputs?: Integrations_Paused_AgentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Paused_AgentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_paused_agent(inputs)
	if (locale === "cs") return __cs.integrations_paused_agent(inputs)
	return __en.integrations_paused_agent(inputs)
});
/**
* | output |
* | --- |
* | "Confirm the agent first." |
*
* @param {Integrations_Paused_Agent_FirstInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_paused_agent_first = /** @type {((inputs?: Integrations_Paused_Agent_FirstInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Paused_Agent_FirstInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_paused_agent_first(inputs)
	if (locale === "cs") return __cs.integrations_paused_agent_first(inputs)
	return __en.integrations_paused_agent_first(inputs)
});
/**
* | output |
* | --- |
* | "Confirm" |
*
* @param {Integrations_Paused_ConfirmInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_paused_confirm = /** @type {((inputs?: Integrations_Paused_ConfirmInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Paused_ConfirmInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_paused_confirm(inputs)
	if (locale === "cs") return __cs.integrations_paused_confirm(inputs)
	return __en.integrations_paused_confirm(inputs)
});
/**
* | output |
* | --- |
* | "Confirm {name}" |
*
* @param {Integrations_Paused_Confirm_NamedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_paused_confirm_named = /** @type {((inputs: Integrations_Paused_Confirm_NamedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Paused_Confirm_NamedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_paused_confirm_named(inputs)
	if (locale === "cs") return __cs.integrations_paused_confirm_named(inputs)
	return __en.integrations_paused_confirm_named(inputs)
});
/**
* | output |
* | --- |
* | "Confirmed. It works again." |
*
* @param {Integrations_Paused_ConfirmedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_paused_confirmed = /** @type {((inputs?: Integrations_Paused_ConfirmedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Paused_ConfirmedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_paused_confirmed(inputs)
	if (locale === "cs") return __cs.integrations_paused_confirmed(inputs)
	return __en.integrations_paused_confirmed(inputs)
});
/**
* | output |
* | --- |
* | "It has ended, so it can't be confirmed any more." |
*
* @param {Integrations_Paused_EndedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_paused_ended = /** @type {((inputs?: Integrations_Paused_EndedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Paused_EndedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_paused_ended(inputs)
	if (locale === "cs") return __cs.integrations_paused_ended(inputs)
	return __en.integrations_paused_ended(inputs)
});
/**
* | output |
* | --- |
* | "Whoever granted it may no longer do so, so it can't be confirmed. Revoke it. Someone who may approve posts of this agent on this channel can grant a new one." |
*
* @param {Integrations_Paused_GranterInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_paused_granter = /** @type {((inputs?: Integrations_Paused_GranterInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Paused_GranterInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_paused_granter(inputs)
	if (locale === "cs") return __cs.integrations_paused_granter(inputs)
	return __en.integrations_paused_granter(inputs)
});
/**
* | output |
* | --- |
* | "Came back with a backup. Confirm it if you still use it, or revoke it." |
*
* @param {Integrations_Paused_KeyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_paused_key = /** @type {((inputs?: Integrations_Paused_KeyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Paused_KeyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_paused_key(inputs)
	if (locale === "cs") return __cs.integrations_paused_key(inputs)
	return __en.integrations_paused_key(inputs)
});
/**
* | output |
* | --- |
* | "This channel now asks for more than one approval, so a standing approval no longer covers it. Revoke it." |
*
* @param {Integrations_Paused_More_ApprovalsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_paused_more_approvals = /** @type {((inputs?: Integrations_Paused_More_ApprovalsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Paused_More_ApprovalsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_paused_more_approvals(inputs)
	if (locale === "cs") return __cs.integrations_paused_more_approvals(inputs)
	return __en.integrations_paused_more_approvals(inputs)
});
/**
* | output |
* | --- |
* | "Posts on this channel need a person's consent each time, so a standing approval can't cover them. Revoke it." |
*
* @param {Integrations_Paused_Needs_ConsentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_paused_needs_consent = /** @type {((inputs?: Integrations_Paused_Needs_ConsentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Paused_Needs_ConsentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_paused_needs_consent(inputs)
	if (locale === "cs") return __cs.integrations_paused_needs_consent(inputs)
	return __en.integrations_paused_needs_consent(inputs)
});
/**
* | output |
* | --- |
* | "You can't confirm this one: it takes an owner or admin who may approve posts on this channel. It can also be revoked and granted again." |
*
* @param {Integrations_Paused_Not_ApproverInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_paused_not_approver = /** @type {((inputs?: Integrations_Paused_Not_ApproverInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Paused_Not_ApproverInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_paused_not_approver(inputs)
	if (locale === "cs") return __cs.integrations_paused_not_approver(inputs)
	return __en.integrations_paused_not_approver(inputs)
});
/**
* | output |
* | --- |
* | "You're responsible for this agent, and this channel doesn't let you approve your own posts. Another owner or admin who may approve can confirm it." |
*
* @param {Integrations_Paused_Self_ApprovalInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_paused_self_approval = /** @type {((inputs?: Integrations_Paused_Self_ApprovalInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Paused_Self_ApprovalInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_paused_self_approval(inputs)
	if (locale === "cs") return __cs.integrations_paused_self_approval(inputs)
	return __en.integrations_paused_self_approval(inputs)
});
/**
* | output |
* | --- |
* | "Only owners and admins can change these settings." |
*
* @param {Integrations_Read_OnlyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_read_only = /** @type {((inputs?: Integrations_Read_OnlyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Read_OnlyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_read_only(inputs)
	if (locale === "cs") return __cs.integrations_read_only(inputs)
	return __en.integrations_read_only(inputs)
});
/**
* | output |
* | --- |
* | "Not yours? Ask an owner or admin of this workspace to revoke it." |
*
* @param {Integrations_Review_AskInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_review_ask = /** @type {((inputs?: Integrations_Review_AskInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Review_AskInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_review_ask(inputs)
	if (locale === "cs") return __cs.integrations_review_ask(inputs)
	return __en.integrations_review_ask(inputs)
});
/**
* | output |
* | --- |
* | "The way you sign in has changed. Someone who knew your old password could have made a key or let an agent in. Revoke what you don't recognize." |
*
* @param {Integrations_Review_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_review_body = /** @type {((inputs?: Integrations_Review_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Review_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_review_body(inputs)
	if (locale === "cs") return __cs.integrations_review_body(inputs)
	return __en.integrations_review_body(inputs)
});
/**
* | output |
* | --- |
* | "Continue" |
*
* @param {Integrations_Review_ContinueInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_review_continue = /** @type {((inputs?: Integrations_Review_ContinueInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Review_ContinueInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_review_continue(inputs)
	if (locale === "cs") return __cs.integrations_review_continue(inputs)
	return __en.integrations_review_continue(inputs)
});
/**
* | output |
* | --- |
* | "No active keys or agents are left." |
*
* @param {Integrations_Review_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_review_empty = /** @type {((inputs?: Integrations_Review_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Review_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_review_empty(inputs)
	if (locale === "cs") return __cs.integrations_review_empty(inputs)
	return __en.integrations_review_empty(inputs)
});
/**
* | output |
* | --- |
* | "Keep agent" |
*
* @param {Integrations_Review_Keep_AgentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_review_keep_agent = /** @type {((inputs?: Integrations_Review_Keep_AgentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Review_Keep_AgentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_review_keep_agent(inputs)
	if (locale === "cs") return __cs.integrations_review_keep_agent(inputs)
	return __en.integrations_review_keep_agent(inputs)
});
/**
* | output |
* | --- |
* | "Connected agent" |
*
* @param {Integrations_Review_Kind_AgentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_review_kind_agent = /** @type {((inputs?: Integrations_Review_Kind_AgentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Review_Kind_AgentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_review_kind_agent(inputs)
	if (locale === "cs") return __cs.integrations_review_kind_agent(inputs)
	return __en.integrations_review_kind_agent(inputs)
});
/**
* | output |
* | --- |
* | "The rest is mine" |
*
* @param {Integrations_Review_MineInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_review_mine = /** @type {((inputs?: Integrations_Review_MineInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Review_MineInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_review_mine(inputs)
	if (locale === "cs") return __cs.integrations_review_mine(inputs)
	return __en.integrations_review_mine(inputs)
});
/**
* | output |
* | --- |
* | "A key or agent was added in the meantime. Check the list again." |
*
* @param {Integrations_Review_NewInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_review_new = /** @type {((inputs?: Integrations_Review_NewInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Review_NewInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_review_new(inputs)
	if (locale === "cs") return __cs.integrations_review_new(inputs)
	return __en.integrations_review_new(inputs)
});
/**
* | output |
* | --- |
* | "Revoke" |
*
* @param {Integrations_Review_Revoke_AgentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_review_revoke_agent = /** @type {((inputs?: Integrations_Review_Revoke_AgentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Review_Revoke_AgentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_review_revoke_agent(inputs)
	if (locale === "cs") return __cs.integrations_review_revoke_agent(inputs)
	return __en.integrations_review_revoke_agent(inputs)
});
/**
* | output |
* | --- |
* | "Added {time}" |
*
* @param {Integrations_Review_SinceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_review_since = /** @type {((inputs: Integrations_Review_SinceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Review_SinceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_review_since(inputs)
	if (locale === "cs") return __cs.integrations_review_since(inputs)
	return __en.integrations_review_since(inputs)
});
/**
* | output |
* | --- |
* | "Check your keys and agents" |
*
* @param {Integrations_Review_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_review_title = /** @type {((inputs?: Integrations_Review_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Review_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_review_title(inputs)
	if (locale === "cs") return __cs.integrations_review_title(inputs)
	return __en.integrations_review_title(inputs)
});
/**
* | output |
* | --- |
* | "Its sign-in went to {host}" |
*
* @param {Integrations_Review_Went_ToInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_review_went_to = /** @type {((inputs: Integrations_Review_Went_ToInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Review_Went_ToInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_review_went_to(inputs)
	if (locale === "cs") return __cs.integrations_review_went_to(inputs)
	return __en.integrations_review_went_to(inputs)
});
/**
* | output |
* | --- |
* | "Done" |
*
* @param {Integrations_Secret_DoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_secret_done = /** @type {((inputs?: Integrations_Secret_DoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Secret_DoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_secret_done(inputs)
	if (locale === "cs") return __cs.integrations_secret_done(inputs)
	return __en.integrations_secret_done(inputs)
});
/**
* | output |
* | --- |
* | "Daily cap" |
*
* @param {Integrations_Standing_CapInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_standing_cap = /** @type {((inputs?: Integrations_Standing_CapInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Standing_CapInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_standing_cap(inputs)
	if (locale === "cs") return __cs.integrations_standing_cap(inputs)
	return __en.integrations_standing_cap(inputs)
});
/**
* | output |
* | --- |
* | "Pick a whole number from 1 to 20." |
*
* @param {Integrations_Standing_Cap_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_standing_cap_invalid = /** @type {((inputs?: Integrations_Standing_Cap_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Standing_Cap_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_standing_cap_invalid(inputs)
	if (locale === "cs") return __cs.integrations_standing_cap_invalid(inputs)
	return __en.integrations_standing_cap_invalid(inputs)
});
/**
* | output |
* | --- |
* | "Channel" |
*
* @param {Integrations_Standing_ChannelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_standing_channel = /** @type {((inputs?: Integrations_Standing_ChannelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Standing_ChannelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_standing_channel(inputs)
	if (locale === "cs") return __cs.integrations_standing_channel(inputs)
	return __en.integrations_standing_channel(inputs)
});
/**
* | output |
* | --- |
* | "Pick a channel." |
*
* @param {Integrations_Standing_Channel_MissingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_standing_channel_missing = /** @type {((inputs?: Integrations_Standing_Channel_MissingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Standing_Channel_MissingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_standing_channel_missing(inputs)
	if (locale === "cs") return __cs.integrations_standing_channel_missing(inputs)
	return __en.integrations_standing_channel_missing(inputs)
});
/**
* | output |
* | --- |
* | "Choose a channel" |
*
* @param {Integrations_Standing_ChooseInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_standing_choose = /** @type {((inputs?: Integrations_Standing_ChooseInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Standing_ChooseInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_standing_choose(inputs)
	if (locale === "cs") return __cs.integrations_standing_choose(inputs)
	return __en.integrations_standing_choose(inputs)
});
/**
* | output |
* | --- |
* | "Pick a date within the next 90 days." |
*
* @param {Integrations_Standing_Date_FarInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_standing_date_far = /** @type {((inputs?: Integrations_Standing_Date_FarInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Standing_Date_FarInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_standing_date_far(inputs)
	if (locale === "cs") return __cs.integrations_standing_date_far(inputs)
	return __en.integrations_standing_date_far(inputs)
});
/**
* | output |
* | --- |
* | "Pick a date from today on." |
*
* @param {Integrations_Standing_Date_PastInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_standing_date_past = /** @type {((inputs?: Integrations_Standing_Date_PastInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Standing_Date_PastInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_standing_date_past(inputs)
	if (locale === "cs") return __cs.integrations_standing_date_past(inputs)
	return __en.integrations_standing_date_past(inputs)
});
/**
* | output |
* | --- |
* | "This key already has a standing approval on this channel. Revoke it first." |
*
* @param {Integrations_Standing_DuplicateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_standing_duplicate = /** @type {((inputs?: Integrations_Standing_DuplicateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Standing_DuplicateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_standing_duplicate(inputs)
	if (locale === "cs") return __cs.integrations_standing_duplicate(inputs)
	return __en.integrations_standing_duplicate(inputs)
});
/**
* | output |
* | --- |
* | "Ends" |
*
* @param {Integrations_Standing_EndsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_standing_ends = /** @type {((inputs?: Integrations_Standing_EndsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Standing_EndsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_standing_ends(inputs)
	if (locale === "cs") return __cs.integrations_standing_ends(inputs)
	return __en.integrations_standing_ends(inputs)
});
/**
* | output |
* | --- |
* | "Posts this key writes for this channel, scheduled before the end date, go out without an approval of each one, up to the daily cap. Revoke it to stop them." |
*
* @param {Integrations_Standing_ExplanationInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_standing_explanation = /** @type {((inputs?: Integrations_Standing_ExplanationInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Standing_ExplanationInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_standing_explanation(inputs)
	if (locale === "cs") return __cs.integrations_standing_explanation(inputs)
	return __en.integrations_standing_explanation(inputs)
});
/**
* | output |
* | --- |
* | "Grant standing approval" |
*
* @param {Integrations_Standing_GrantInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_standing_grant = /** @type {((inputs?: Integrations_Standing_GrantInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Standing_GrantInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_standing_grant(inputs)
	if (locale === "cs") return __cs.integrations_standing_grant(inputs)
	return __en.integrations_standing_grant(inputs)
});
/**
* | output |
* | --- |
* | "Standing approval granted." |
*
* @param {Integrations_Standing_GrantedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_standing_granted = /** @type {((inputs?: Integrations_Standing_GrantedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Standing_GrantedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_standing_granted(inputs)
	if (locale === "cs") return __cs.integrations_standing_granted(inputs)
	return __en.integrations_standing_granted(inputs)
});
/**
* | output |
* | --- |
* | "Granting a standing approval needs your password." |
*
* @param {Integrations_Standing_PasswordInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_standing_password = /** @type {((inputs?: Integrations_Standing_PasswordInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Standing_PasswordInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_standing_password(inputs)
	if (locale === "cs") return __cs.integrations_standing_password(inputs)
	return __en.integrations_standing_password(inputs)
});
/**
* | output |
* | --- |
* | "This channel's approval policy asks for more than one approval, so a standing approval can't cover it." |
*
* @param {Integrations_Standing_PolicyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_standing_policy = /** @type {((inputs?: Integrations_Standing_PolicyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Standing_PolicyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_standing_policy(inputs)
	if (locale === "cs") return __cs.integrations_standing_policy(inputs)
	return __en.integrations_standing_policy(inputs)
});
/**
* | output |
* | --- |
* | "Grant" |
*
* @param {Integrations_Standing_SubmitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_standing_submit = /** @type {((inputs?: Integrations_Standing_SubmitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Standing_SubmitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_standing_submit(inputs)
	if (locale === "cs") return __cs.integrations_standing_submit(inputs)
	return __en.integrations_standing_submit(inputs)
});
/**
* | output |
* | --- |
* | "Add endpoint" |
*
* @param {Integrations_Webhooks_AddInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_add = /** @type {((inputs?: Integrations_Webhooks_AddInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_AddInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_add(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_add(inputs)
	return __en.integrations_webhooks_add(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} attempt" |
* | * | "{count} attempts" |
*
* @param {Integrations_Webhooks_AttemptsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_attempts = /** @type {((inputs: Integrations_Webhooks_AttemptsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_AttemptsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_attempts(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_attempts(inputs)
	return __en.integrations_webhooks_attempts(inputs)
});
/**
* | output |
* | --- |
* | "Cancel" |
*
* @param {Integrations_Webhooks_CancelInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_cancel = /** @type {((inputs?: Integrations_Webhooks_CancelInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_CancelInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_cancel(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_cancel(inputs)
	return __en.integrations_webhooks_cancel(inputs)
});
/**
* | output |
* | --- |
* | "Close" |
*
* @param {Integrations_Webhooks_CloseInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_close = /** @type {((inputs?: Integrations_Webhooks_CloseInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_CloseInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_close(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_close(inputs)
	return __en.integrations_webhooks_close(inputs)
});
/**
* | output |
* | --- |
* | "Confirmed. Events are sent while the endpoint is on and publishing isn't paused." |
*
* @param {Integrations_Webhooks_ConfirmedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_confirmed = /** @type {((inputs?: Integrations_Webhooks_ConfirmedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_ConfirmedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_confirmed(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_confirmed(inputs)
	return __en.integrations_webhooks_confirmed(inputs)
});
/**
* | output |
* | --- |
* | "Secret copied" |
*
* @param {Integrations_Webhooks_CopiedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_copied = /** @type {((inputs?: Integrations_Webhooks_CopiedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_CopiedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_copied(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_copied(inputs)
	return __en.integrations_webhooks_copied(inputs)
});
/**
* | output |
* | --- |
* | "Copy secret" |
*
* @param {Integrations_Webhooks_CopyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_copy = /** @type {((inputs?: Integrations_Webhooks_CopyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_CopyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_copy(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_copy(inputs)
	return __en.integrations_webhooks_copy(inputs)
});
/**
* | output |
* | --- |
* | "Couldn't copy. Select the secret and copy it yourself." |
*
* @param {Integrations_Webhooks_Copy_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_copy_failed = /** @type {((inputs?: Integrations_Webhooks_Copy_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Copy_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_copy_failed(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_copy_failed(inputs)
	return __en.integrations_webhooks_copy_failed(inputs)
});
/**
* | output |
* | --- |
* | "Delete" |
*
* @param {Integrations_Webhooks_DeleteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_delete = /** @type {((inputs?: Integrations_Webhooks_DeleteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_DeleteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_delete(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_delete(inputs)
	return __en.integrations_webhooks_delete(inputs)
});
/**
* | output |
* | --- |
* | "Deliveries still waiting for it are dropped. This can't be undone." |
*
* @param {Integrations_Webhooks_Delete_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_delete_body = /** @type {((inputs?: Integrations_Webhooks_Delete_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Delete_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_delete_body(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_delete_body(inputs)
	return __en.integrations_webhooks_delete_body(inputs)
});
/**
* | output |
* | --- |
* | "Delete {host}" |
*
* @param {Integrations_Webhooks_Delete_NamedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_delete_named = /** @type {((inputs: Integrations_Webhooks_Delete_NamedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Delete_NamedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_delete_named(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_delete_named(inputs)
	return __en.integrations_webhooks_delete_named(inputs)
});
/**
* | output |
* | --- |
* | "Delete this endpoint?" |
*
* @param {Integrations_Webhooks_Delete_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_delete_title = /** @type {((inputs?: Integrations_Webhooks_Delete_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Delete_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_delete_title(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_delete_title(inputs)
	return __en.integrations_webhooks_delete_title(inputs)
});
/**
* | output |
* | --- |
* | "Endpoint deleted" |
*
* @param {Integrations_Webhooks_DeletedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_deleted = /** @type {((inputs?: Integrations_Webhooks_DeletedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_DeletedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_deleted(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_deleted(inputs)
	return __en.integrations_webhooks_deleted(inputs)
});
/**
* | output |
* | --- |
* | "Deliveries" |
*
* @param {Integrations_Webhooks_DeliveriesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_deliveries = /** @type {((inputs?: Integrations_Webhooks_DeliveriesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_DeliveriesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_deliveries(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_deliveries(inputs)
	return __en.integrations_webhooks_deliveries(inputs)
});
/**
* | output |
* | --- |
* | "No deliveries yet." |
*
* @param {Integrations_Webhooks_Deliveries_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_deliveries_empty = /** @type {((inputs?: Integrations_Webhooks_Deliveries_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Deliveries_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_deliveries_empty(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_deliveries_empty(inputs)
	return __en.integrations_webhooks_deliveries_empty(inputs)
});
/**
* | output |
* | --- |
* | "Load more" |
*
* @param {Integrations_Webhooks_Deliveries_MoreInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_deliveries_more = /** @type {((inputs?: Integrations_Webhooks_Deliveries_MoreInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Deliveries_MoreInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_deliveries_more(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_deliveries_more(inputs)
	return __en.integrations_webhooks_deliveries_more(inputs)
});
/**
* | output |
* | --- |
* | "Deliveries to {host}" |
*
* @param {Integrations_Webhooks_Deliveries_NamedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_deliveries_named = /** @type {((inputs: Integrations_Webhooks_Deliveries_NamedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Deliveries_NamedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_deliveries_named(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_deliveries_named(inputs)
	return __en.integrations_webhooks_deliveries_named(inputs)
});
/**
* | output |
* | --- |
* | "Edit" |
*
* @param {Integrations_Webhooks_EditInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_edit = /** @type {((inputs?: Integrations_Webhooks_EditInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_EditInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_edit(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_edit(inputs)
	return __en.integrations_webhooks_edit(inputs)
});
/**
* | output |
* | --- |
* | "Edit {host}" |
*
* @param {Integrations_Webhooks_Edit_NamedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_edit_named = /** @type {((inputs: Integrations_Webhooks_Edit_NamedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Edit_NamedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_edit_named(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_edit_named(inputs)
	return __en.integrations_webhooks_edit_named(inputs)
});
/**
* | output |
* | --- |
* | "Edit endpoint" |
*
* @param {Integrations_Webhooks_Edit_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_edit_title = /** @type {((inputs?: Integrations_Webhooks_Edit_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Edit_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_edit_title(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_edit_title(inputs)
	return __en.integrations_webhooks_edit_title(inputs)
});
/**
* | output |
* | --- |
* | "No webhook endpoints yet." |
*
* @param {Integrations_Webhooks_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_empty = /** @type {((inputs?: Integrations_Webhooks_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_empty(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_empty(inputs)
	return __en.integrations_webhooks_empty(inputs)
});
/**
* | output |
* | --- |
* | "Send deliveries to {host}" |
*
* @param {Integrations_Webhooks_Enabled_NamedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_enabled_named = /** @type {((inputs: Integrations_Webhooks_Enabled_NamedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Enabled_NamedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_enabled_named(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_enabled_named(inputs)
	return __en.integrations_webhooks_enabled_named(inputs)
});
/**
* | output |
* | --- |
* | "This address isn't allowed" |
*
* @param {Integrations_Webhooks_Error_BlockedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_error_blocked = /** @type {((inputs?: Integrations_Webhooks_Error_BlockedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Error_BlockedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_error_blocked(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_error_blocked(inputs)
	return __en.integrations_webhooks_error_blocked(inputs)
});
/**
* | output |
* | --- |
* | "Not sent because the endpoint was turned off" |
*
* @param {Integrations_Webhooks_Error_DisabledInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_error_disabled = /** @type {((inputs?: Integrations_Webhooks_Error_DisabledInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Error_DisabledInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_error_disabled(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_error_disabled(inputs)
	return __en.integrations_webhooks_error_disabled(inputs)
});
/**
* | output |
* | --- |
* | "The endpoint's host name wasn't found" |
*
* @param {Integrations_Webhooks_Error_DnsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_error_dns = /** @type {((inputs?: Integrations_Webhooks_Error_DnsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Error_DnsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_error_dns(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_error_dns(inputs)
	return __en.integrations_webhooks_error_dns(inputs)
});
/**
* | output |
* | --- |
* | "Delivery failed" |
*
* @param {Integrations_Webhooks_Error_GenericInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_error_generic = /** @type {((inputs?: Integrations_Webhooks_Error_GenericInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Error_GenericInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_error_generic(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_error_generic(inputs)
	return __en.integrations_webhooks_error_generic(inputs)
});
/**
* | output |
* | --- |
* | "Sending failed on this server" |
*
* @param {Integrations_Webhooks_Error_InternalInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_error_internal = /** @type {((inputs?: Integrations_Webhooks_Error_InternalInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Error_InternalInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_error_internal(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_error_internal(inputs)
	return __en.integrations_webhooks_error_internal(inputs)
});
/**
* | output |
* | --- |
* | "Stopped after interrupted attempts" |
*
* @param {Integrations_Webhooks_Error_InterruptedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_error_interrupted = /** @type {((inputs?: Integrations_Webhooks_Error_InterruptedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Error_InterruptedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_error_interrupted(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_error_interrupted(inputs)
	return __en.integrations_webhooks_error_interrupted(inputs)
});
/**
* | output |
* | --- |
* | "Couldn't connect to the endpoint" |
*
* @param {Integrations_Webhooks_Error_NetworkInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_error_network = /** @type {((inputs?: Integrations_Webhooks_Error_NetworkInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Error_NetworkInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_error_network(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_error_network(inputs)
	return __en.integrations_webhooks_error_network(inputs)
});
/**
* | output |
* | --- |
* | "The address points to a private network" |
*
* @param {Integrations_Webhooks_Error_PrivateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_error_private = /** @type {((inputs?: Integrations_Webhooks_Error_PrivateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Error_PrivateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_error_private(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_error_private(inputs)
	return __en.integrations_webhooks_error_private(inputs)
});
/**
* | output |
* | --- |
* | "The endpoint answered with a redirect" |
*
* @param {Integrations_Webhooks_Error_RedirectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_error_redirect = /** @type {((inputs?: Integrations_Webhooks_Error_RedirectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Error_RedirectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_error_redirect(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_error_redirect(inputs)
	return __en.integrations_webhooks_error_redirect(inputs)
});
/**
* | output |
* | --- |
* | "The endpoint didn't answer in time" |
*
* @param {Integrations_Webhooks_Error_TimeoutInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_error_timeout = /** @type {((inputs?: Integrations_Webhooks_Error_TimeoutInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Error_TimeoutInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_error_timeout(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_error_timeout(inputs)
	return __en.integrations_webhooks_error_timeout(inputs)
});
/**
* | output |
* | --- |
* | "The endpoint's response was too large" |
*
* @param {Integrations_Webhooks_Error_Too_LargeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_error_too_large = /** @type {((inputs?: Integrations_Webhooks_Error_Too_LargeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Error_Too_LargeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_error_too_large(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_error_too_large(inputs)
	return __en.integrations_webhooks_error_too_large(inputs)
});
/**
* | output |
* | --- |
* | "Channel access expiring soon" |
*
* @param {Integrations_Webhooks_Event_Channel_ExpiringInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_event_channel_expiring = /** @type {((inputs?: Integrations_Webhooks_Event_Channel_ExpiringInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Event_Channel_ExpiringInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_event_channel_expiring(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_event_channel_expiring(inputs)
	return __en.integrations_webhooks_event_channel_expiring(inputs)
});
/**
* | output |
* | --- |
* | "Channel needs reconnecting" |
*
* @param {Integrations_Webhooks_Event_Channel_Needs_ReauthInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_event_channel_needs_reauth = /** @type {((inputs?: Integrations_Webhooks_Event_Channel_Needs_ReauthInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Event_Channel_Needs_ReauthInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_event_channel_needs_reauth(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_event_channel_needs_reauth(inputs)
	return __en.integrations_webhooks_event_channel_needs_reauth(inputs)
});
/**
* | output |
* | --- |
* | "Channel reconnected" |
*
* @param {Integrations_Webhooks_Event_Channel_ReconnectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_event_channel_reconnected = /** @type {((inputs?: Integrations_Webhooks_Event_Channel_ReconnectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Event_Channel_ReconnectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_event_channel_reconnected(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_event_channel_reconnected(inputs)
	return __en.integrations_webhooks_event_channel_reconnected(inputs)
});
/**
* | output |
* | --- |
* | "Waiting to be posted by hand" |
*
* @param {Integrations_Webhooks_Event_Destination_Awaiting_ManualInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_event_destination_awaiting_manual = /** @type {((inputs?: Integrations_Webhooks_Event_Destination_Awaiting_ManualInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Event_Destination_Awaiting_ManualInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_event_destination_awaiting_manual(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_event_destination_awaiting_manual(inputs)
	return __en.integrations_webhooks_event_destination_awaiting_manual(inputs)
});
/**
* | output |
* | --- |
* | "Blocked before publishing" |
*
* @param {Integrations_Webhooks_Event_Destination_BlockedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_event_destination_blocked = /** @type {((inputs?: Integrations_Webhooks_Event_Destination_BlockedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Event_Destination_BlockedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_event_destination_blocked(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_event_destination_blocked(inputs)
	return __en.integrations_webhooks_event_destination_blocked(inputs)
});
/**
* | output |
* | --- |
* | "Failed on a channel" |
*
* @param {Integrations_Webhooks_Event_Destination_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_event_destination_failed = /** @type {((inputs?: Integrations_Webhooks_Event_Destination_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Event_Destination_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_event_destination_failed(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_event_destination_failed(inputs)
	return __en.integrations_webhooks_event_destination_failed(inputs)
});
/**
* | output |
* | --- |
* | "Published on a channel" |
*
* @param {Integrations_Webhooks_Event_Destination_PublishedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_event_destination_published = /** @type {((inputs?: Integrations_Webhooks_Event_Destination_PublishedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Event_Destination_PublishedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_event_destination_published(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_event_destination_published(inputs)
	return __en.integrations_webhooks_event_destination_published(inputs)
});
/**
* | output |
* | --- |
* | "Publishing unconfirmed" |
*
* @param {Integrations_Webhooks_Event_Destination_UnconfirmedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_event_destination_unconfirmed = /** @type {((inputs?: Integrations_Webhooks_Event_Destination_UnconfirmedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Event_Destination_UnconfirmedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_event_destination_unconfirmed(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_event_destination_unconfirmed(inputs)
	return __en.integrations_webhooks_event_destination_unconfirmed(inputs)
});
/**
* | output |
* | --- |
* | "Approval requested" |
*
* @param {Integrations_Webhooks_Event_Post_Approval_RequestedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_event_post_approval_requested = /** @type {((inputs?: Integrations_Webhooks_Event_Post_Approval_RequestedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Event_Post_Approval_RequestedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_event_post_approval_requested(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_event_post_approval_requested(inputs)
	return __en.integrations_webhooks_event_post_approval_requested(inputs)
});
/**
* | output |
* | --- |
* | "Post approved" |
*
* @param {Integrations_Webhooks_Event_Post_ApprovedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_event_post_approved = /** @type {((inputs?: Integrations_Webhooks_Event_Post_ApprovedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Event_Post_ApprovedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_event_post_approved(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_event_post_approved(inputs)
	return __en.integrations_webhooks_event_post_approved(inputs)
});
/**
* | output |
* | --- |
* | "Post finished on all its channels" |
*
* @param {Integrations_Webhooks_Event_Post_CompletedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_event_post_completed = /** @type {((inputs?: Integrations_Webhooks_Event_Post_CompletedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Event_Post_CompletedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_event_post_completed(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_event_post_completed(inputs)
	return __en.integrations_webhooks_event_post_completed(inputs)
});
/**
* | output |
* | --- |
* | "Post rejected" |
*
* @param {Integrations_Webhooks_Event_Post_RejectedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_event_post_rejected = /** @type {((inputs?: Integrations_Webhooks_Event_Post_RejectedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Event_Post_RejectedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_event_post_rejected(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_event_post_rejected(inputs)
	return __en.integrations_webhooks_event_post_rejected(inputs)
});
/**
* | output |
* | --- |
* | "Network app needs attention" |
*
* @param {Integrations_Webhooks_Event_Provider_App_MisconfiguredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_event_provider_app_misconfigured = /** @type {((inputs?: Integrations_Webhooks_Event_Provider_App_MisconfiguredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Event_Provider_App_MisconfiguredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_event_provider_app_misconfigured(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_event_provider_app_misconfigured(inputs)
	return __en.integrations_webhooks_event_provider_app_misconfigured(inputs)
});
/**
* | output |
* | --- |
* | "Test event" |
*
* @param {Integrations_Webhooks_Event_Webhook_TestInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_event_webhook_test = /** @type {((inputs?: Integrations_Webhooks_Event_Webhook_TestInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Event_Webhook_TestInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_event_webhook_test(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_event_webhook_test(inputs)
	return __en.integrations_webhooks_event_webhook_test(inputs)
});
/**
* | output |
* | --- |
* | "Events" |
*
* @param {Integrations_Webhooks_EventsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_events = /** @type {((inputs?: Integrations_Webhooks_EventsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_EventsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_events(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_events(inputs)
	return __en.integrations_webhooks_events(inputs)
});
/**
* | output |
* | --- |
* | "This endpoint was turned off because its deliveries kept failing. Fix the receiving server, then turn it back on." |
*
* @param {Integrations_Webhooks_FailingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_failing = /** @type {((inputs?: Integrations_Webhooks_FailingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_FailingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_failing(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_failing(inputs)
	return __en.integrations_webhooks_failing(inputs)
});
/**
* | output |
* | --- |
* | "Deliveries have been failing since {time}." |
*
* @param {Integrations_Webhooks_Failing_SinceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_failing_since = /** @type {((inputs: Integrations_Webhooks_Failing_SinceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Failing_SinceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_failing_since(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_failing_since(inputs)
	return __en.integrations_webhooks_failing_since(inputs)
});
/**
* | output |
* | --- |
* | "HTTP {status}" |
*
* @param {Integrations_Webhooks_Http_StatusInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_http_status = /** @type {((inputs: Integrations_Webhooks_Http_StatusInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Http_StatusInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_http_status(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_http_status(inputs)
	return __en.integrations_webhooks_http_status(inputs)
});
/**
* | output |
* | --- |
* | "Webhooks send an HTTPS request to your server whenever something happens in this workspace, such as a post going out or a channel needing to reconnect." |
*
* @param {Integrations_Webhooks_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_intro = /** @type {((inputs?: Integrations_Webhooks_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_intro(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_intro(inputs)
	return __en.integrations_webhooks_intro(inputs)
});
/**
* | output |
* | --- |
* | "Keep endpoint" |
*
* @param {Integrations_Webhooks_Keep_EndpointInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_keep_endpoint = /** @type {((inputs?: Integrations_Webhooks_Keep_EndpointInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Keep_EndpointInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_keep_endpoint(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_keep_endpoint(inputs)
	return __en.integrations_webhooks_keep_endpoint(inputs)
});
/**
* | output |
* | --- |
* | "Keep secret" |
*
* @param {Integrations_Webhooks_Keep_SecretInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_keep_secret = /** @type {((inputs?: Integrations_Webhooks_Keep_SecretInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Keep_SecretInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_keep_secret(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_keep_secret(inputs)
	return __en.integrations_webhooks_keep_secret(inputs)
});
/**
* | output |
* | --- |
* | "This workspace has as many endpoints as it can have. Delete one before you add another." |
*
* @param {Integrations_Webhooks_LimitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_limit = /** @type {((inputs?: Integrations_Webhooks_LimitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_LimitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_limit(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_limit(inputs)
	return __en.integrations_webhooks_limit(inputs)
});
/**
* | output |
* | --- |
* | "Next try {time}" |
*
* @param {Integrations_Webhooks_Next_AttemptInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_next_attempt = /** @type {((inputs: Integrations_Webhooks_Next_AttemptInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Next_AttemptInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_next_attempt(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_next_attempt(inputs)
	return __en.integrations_webhooks_next_attempt(inputs)
});
/**
* | output |
* | --- |
* | "Off" |
*
* @param {Integrations_Webhooks_OffInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_off = /** @type {((inputs?: Integrations_Webhooks_OffInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_OffInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_off(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_off(inputs)
	return __en.integrations_webhooks_off(inputs)
});
/**
* | output |
* | --- |
* | "On" |
*
* @param {Integrations_Webhooks_OnInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_on = /** @type {((inputs?: Integrations_Webhooks_OnInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_OnInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_on(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_on(inputs)
	return __en.integrations_webhooks_on(inputs)
});
/**
* | output |
* | --- |
* | "Came back with a backup. Nothing is sent to it until you confirm it. If the receiver has a newer secret, rotate it first. If you no longer use it, delete it." |
*
* @param {Integrations_Webhooks_PausedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_paused = /** @type {((inputs?: Integrations_Webhooks_PausedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_PausedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_paused(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_paused(inputs)
	return __en.integrations_webhooks_paused(inputs)
});
/**
* | output |
* | --- |
* | "Rotate secret" |
*
* @param {Integrations_Webhooks_RotateInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_rotate = /** @type {((inputs?: Integrations_Webhooks_RotateInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_RotateInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_rotate(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_rotate(inputs)
	return __en.integrations_webhooks_rotate(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "You get a new secret. For the next {count} hour, deliveries carry signatures from the new and the current secret, so your server keeps accepting them while y..." |
* | * | "You get a new secret. For the next {count} hours, deliveries carry signatures from the new and the current secret, so your server keeps accepting them while ..." |
*
* @param {Integrations_Webhooks_Rotate_BodyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_rotate_body = /** @type {((inputs: Integrations_Webhooks_Rotate_BodyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Rotate_BodyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_rotate_body(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_rotate_body(inputs)
	return __en.integrations_webhooks_rotate_body(inputs)
});
/**
* | output |
* | --- |
* | "Rotate" |
*
* @param {Integrations_Webhooks_Rotate_ConfirmInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_rotate_confirm = /** @type {((inputs?: Integrations_Webhooks_Rotate_ConfirmInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Rotate_ConfirmInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_rotate_confirm(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_rotate_confirm(inputs)
	return __en.integrations_webhooks_rotate_confirm(inputs)
});
/**
* | output |
* | --- |
* | "Rotate the signing secret of {host}" |
*
* @param {Integrations_Webhooks_Rotate_NamedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_rotate_named = /** @type {((inputs: Integrations_Webhooks_Rotate_NamedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Rotate_NamedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_rotate_named(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_rotate_named(inputs)
	return __en.integrations_webhooks_rotate_named(inputs)
});
/**
* | output |
* | --- |
* | "Rotate the signing secret?" |
*
* @param {Integrations_Webhooks_Rotate_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_rotate_title = /** @type {((inputs?: Integrations_Webhooks_Rotate_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Rotate_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_rotate_title(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_rotate_title(inputs)
	return __en.integrations_webhooks_rotate_title(inputs)
});
/**
* | output |
* | --- |
* | "Endpoint saved" |
*
* @param {Integrations_Webhooks_SavedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_saved = /** @type {((inputs?: Integrations_Webhooks_SavedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_SavedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_saved(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_saved(inputs)
	return __en.integrations_webhooks_saved(inputs)
});
/**
* | output |
* | --- |
* | "Copy this secret now. You won't see it again." |
*
* @param {Integrations_Webhooks_Secret_OnceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_secret_once = /** @type {((inputs?: Integrations_Webhooks_Secret_OnceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Secret_OnceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_secret_once(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_secret_once(inputs)
	return __en.integrations_webhooks_secret_once(inputs)
});
/**
* | output |
* | --- |
* | "The previous secret keeps working until {time}." |
*
* @param {Integrations_Webhooks_Secret_PreviousInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_secret_previous = /** @type {((inputs: Integrations_Webhooks_Secret_PreviousInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Secret_PreviousInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_secret_previous(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_secret_previous(inputs)
	return __en.integrations_webhooks_secret_previous(inputs)
});
/**
* | output |
* | --- |
* | "Signing secret" |
*
* @param {Integrations_Webhooks_Secret_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_secret_title = /** @type {((inputs?: Integrations_Webhooks_Secret_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Secret_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_secret_title(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_secret_title(inputs)
	return __en.integrations_webhooks_secret_title(inputs)
});
/**
* | output |
* | --- |
* | "Your server uses it to check the webhook-signature header of every delivery." |
*
* @param {Integrations_Webhooks_Secret_UseInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_secret_use = /** @type {((inputs?: Integrations_Webhooks_Secret_UseInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Secret_UseInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_secret_use(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_secret_use(inputs)
	return __en.integrations_webhooks_secret_use(inputs)
});
/**
* | output |
* | --- |
* | "Failed" |
*
* @param {Integrations_Webhooks_State_DeadInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_state_dead = /** @type {((inputs?: Integrations_Webhooks_State_DeadInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_State_DeadInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_state_dead(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_state_dead(inputs)
	return __en.integrations_webhooks_state_dead(inputs)
});
/**
* | output |
* | --- |
* | "Delivered" |
*
* @param {Integrations_Webhooks_State_DeliveredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_state_delivered = /** @type {((inputs?: Integrations_Webhooks_State_DeliveredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_State_DeliveredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_state_delivered(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_state_delivered(inputs)
	return __en.integrations_webhooks_state_delivered(inputs)
});
/**
* | output |
* | --- |
* | "Sending" |
*
* @param {Integrations_Webhooks_State_DeliveringInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_state_delivering = /** @type {((inputs?: Integrations_Webhooks_State_DeliveringInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_State_DeliveringInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_state_delivering(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_state_delivering(inputs)
	return __en.integrations_webhooks_state_delivering(inputs)
});
/**
* | output |
* | --- |
* | "Waiting" |
*
* @param {Integrations_Webhooks_State_PendingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_state_pending = /** @type {((inputs?: Integrations_Webhooks_State_PendingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_State_PendingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_state_pending(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_state_pending(inputs)
	return __en.integrations_webhooks_state_pending(inputs)
});
/**
* | output |
* | --- |
* | "Retry scheduled" |
*
* @param {Integrations_Webhooks_State_Retry_WaitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_state_retry_wait = /** @type {((inputs?: Integrations_Webhooks_State_Retry_WaitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_State_Retry_WaitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_state_retry_wait(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_state_retry_wait(inputs)
	return __en.integrations_webhooks_state_retry_wait(inputs)
});
/**
* | output |
* | --- |
* | "Send test" |
*
* @param {Integrations_Webhooks_TestInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_test = /** @type {((inputs?: Integrations_Webhooks_TestInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_TestInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_test(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_test(inputs)
	return __en.integrations_webhooks_test(inputs)
});
/**
* | output |
* | --- |
* | "Turn the endpoint on before you send a test." |
*
* @param {Integrations_Webhooks_Test_DisabledInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_test_disabled = /** @type {((inputs?: Integrations_Webhooks_Test_DisabledInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Test_DisabledInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_test_disabled(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_test_disabled(inputs)
	return __en.integrations_webhooks_test_disabled(inputs)
});
/**
* | output |
* | --- |
* | "You've sent too many test events to this endpoint. Try again in an hour." |
*
* @param {Integrations_Webhooks_Test_LimitInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_test_limit = /** @type {((inputs?: Integrations_Webhooks_Test_LimitInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Test_LimitInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_test_limit(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_test_limit(inputs)
	return __en.integrations_webhooks_test_limit(inputs)
});
/**
* | output |
* | --- |
* | "Send a test event to {host}" |
*
* @param {Integrations_Webhooks_Test_NamedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_test_named = /** @type {((inputs: Integrations_Webhooks_Test_NamedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Test_NamedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_test_named(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_test_named(inputs)
	return __en.integrations_webhooks_test_named(inputs)
});
/**
* | output |
* | --- |
* | "Confirm the endpoint before you send a test." |
*
* @param {Integrations_Webhooks_Test_PausedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_test_paused = /** @type {((inputs?: Integrations_Webhooks_Test_PausedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Test_PausedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_test_paused(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_test_paused(inputs)
	return __en.integrations_webhooks_test_paused(inputs)
});
/**
* | output |
* | --- |
* | "Test event queued. It goes out within a minute." |
*
* @param {Integrations_Webhooks_Test_SentInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_test_sent = /** @type {((inputs?: Integrations_Webhooks_Test_SentInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Test_SentInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_test_sent(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_test_sent(inputs)
	return __en.integrations_webhooks_test_sent(inputs)
});
/**
* | output |
* | --- |
* | "Webhooks" |
*
* @param {Integrations_Webhooks_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_title = /** @type {((inputs?: Integrations_Webhooks_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_title(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_title(inputs)
	return __en.integrations_webhooks_title(inputs)
});
/**
* | output |
* | --- |
* | "Endpoint turned off" |
*
* @param {Integrations_Webhooks_Turned_OffInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_turned_off = /** @type {((inputs?: Integrations_Webhooks_Turned_OffInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Turned_OffInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_turned_off(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_turned_off(inputs)
	return __en.integrations_webhooks_turned_off(inputs)
});
/**
* | output |
* | --- |
* | "Endpoint turned on" |
*
* @param {Integrations_Webhooks_Turned_OnInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_turned_on = /** @type {((inputs?: Integrations_Webhooks_Turned_OnInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Turned_OnInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_turned_on(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_turned_on(inputs)
	return __en.integrations_webhooks_turned_on(inputs)
});
/**
* | output |
* | --- |
* | "Endpoint URL" |
*
* @param {Integrations_Webhooks_UrlInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_url = /** @type {((inputs?: Integrations_Webhooks_UrlInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_UrlInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_url(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_url(inputs)
	return __en.integrations_webhooks_url(inputs)
});
/**
* | output |
* | --- |
* | "An https address on the standard port, for example https://example.com/hooks." |
*
* @param {Integrations_Webhooks_Url_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_url_hint = /** @type {((inputs?: Integrations_Webhooks_Url_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Url_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_url_hint(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_url_hint(inputs)
	return __en.integrations_webhooks_url_hint(inputs)
});
/**
* | output |
* | --- |
* | "Use an https address on the standard port, with a host name and no user name or password." |
*
* @param {Integrations_Webhooks_Url_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_url_invalid = /** @type {((inputs?: Integrations_Webhooks_Url_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Url_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_url_invalid(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_url_invalid(inputs)
	return __en.integrations_webhooks_url_invalid(inputs)
});
/**
* | output |
* | --- |
* | "A new address makes a new signing secret. The old one stops working as soon as you save." |
*
* @param {Integrations_Webhooks_Url_New_SecretInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_url_new_secret = /** @type {((inputs?: Integrations_Webhooks_Url_New_SecretInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Url_New_SecretInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_url_new_secret(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_url_new_secret(inputs)
	return __en.integrations_webhooks_url_new_secret(inputs)
});
/**
* | output |
* | --- |
* | "The endpoint already uses this address. If you missed its new signing secret, rotate the secret." |
*
* @param {Integrations_Webhooks_Url_UnchangedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const integrations_webhooks_url_unchanged = /** @type {((inputs?: Integrations_Webhooks_Url_UnchangedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<Integrations_Webhooks_Url_UnchangedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.integrations_webhooks_url_unchanged(inputs)
	if (locale === "cs") return __cs.integrations_webhooks_url_unchanged(inputs)
	return __en.integrations_webhooks_url_unchanged(inputs)
});
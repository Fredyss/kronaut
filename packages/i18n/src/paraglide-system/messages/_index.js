import { getLocale, experimentalStaticLocale } from "../runtime.js"

/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} System_Api_CriticalInputs */
/** @typedef {{ count: NonNullable<unknown> }} System_Api_Days_LeftInputs */
/** @typedef {{}} System_Api_EndedInputs */
/** @typedef {{}} System_Api_No_SunsetInputs */
/** @typedef {{ date: NonNullable<unknown> }} System_Api_SunsetInputs */
/** @typedef {{}} System_Api_TitleInputs */
/** @typedef {{ version: NonNullable<unknown> }} System_Api_VersionInputs */
/** @typedef {{}} System_Api_WarnInputs */
/** @typedef {{}} System_Broker_AboutInputs */
/** @typedef {{ command: NonNullable<unknown> }} System_Broker_FixInputs */
/** @typedef {{}} System_Broker_Not_AnsweringInputs */
/** @typedef {{}} System_Broker_TitleInputs */
/** @typedef {{}} System_Broker_UnreachableInputs */
/** @typedef {{ duration: NonNullable<unknown> }} System_Cron_DurationInputs */
/** @typedef {{}} System_Cron_FailedInputs */
/** @typedef {{ when: NonNullable<unknown> }} System_Cron_Last_RunInputs */
/** @typedef {{}} System_Cron_NeverInputs */
/** @typedef {{}} System_Cron_RunningInputs */
/** @typedef {{}} System_Cron_StaleInputs */
/** @typedef {{}} System_Cron_TitleInputs */
/** @typedef {{ count: NonNullable<unknown> }} System_Files_DamagedInputs */
/** @typedef {{ version: NonNullable<unknown> }} System_Files_EncryptedInputs */
/** @typedef {{ version: NonNullable<unknown> }} System_Files_EncryptingInputs */
/** @typedef {{}} System_Files_FailedInputs */
/** @typedef {{ count: NonNullable<unknown>, when: NonNullable<unknown> }} System_Files_FoundInputs */
/** @typedef {{}} System_Files_GoodInputs */
/** @typedef {{}} System_Files_Key_CopyInputs */
/** @typedef {{}} System_Files_LogoInputs */
/** @typedef {{}} System_Files_Logo_FixInputs */
/** @typedef {{}} System_Files_NeverInputs */
/** @typedef {{}} System_Files_OriginalInputs */
/** @typedef {{}} System_Files_Original_FixInputs */
/** @typedef {{}} System_Files_RunningInputs */
/** @typedef {{}} System_Files_ThumbnailInputs */
/** @typedef {{}} System_Files_Thumbnail_FixInputs */
/** @typedef {{}} System_Files_TitleInputs */
/** @typedef {{}} System_Files_Waits_Closed_WorkspaceInputs */
/** @typedef {{}} System_Files_Waits_Missing_FileInputs */
/** @typedef {{}} System_Files_Waits_Temporary_FileInputs */
/** @typedef {{}} System_Files_Waits_Unread_WorkspaceInputs */
/** @typedef {{}} System_Guide_Bluesky_Step_1Inputs */
/** @typedef {{}} System_Guide_CallbackInputs */
/** @typedef {{}} System_Guide_Caveat_App_ReviewInputs */
/** @typedef {{}} System_Guide_Caveat_Business_VerificationInputs */
/** @typedef {{ date: NonNullable<unknown> }} System_Guide_Caveat_CheckedInputs */
/** @typedef {{}} System_Guide_Caveat_Legal_EntityInputs */
/** @typedef {{}} System_Guide_Caveat_Login_AvailabilityInputs */
/** @typedef {{}} System_Guide_Caveat_Paid_UsageInputs */
/** @typedef {{}} System_Guide_Caveat_Test_Mode_Token_ExpiryInputs */
/** @typedef {{}} System_Guide_Caveat_Trial_AccessInputs */
/** @typedef {{}} System_Guide_CaveatsInputs */
/** @typedef {{}} System_Guide_CommandInputs */
/** @typedef {{}} System_Guide_Command_FolderInputs */
/** @typedef {{}} System_Guide_Command_HintInputs */
/** @typedef {{}} System_Guide_CopiedInputs */
/** @typedef {{}} System_Guide_Copy_CallbackInputs */
/** @typedef {{}} System_Guide_Copy_CommandInputs */
/** @typedef {{}} System_Guide_Copy_FailedInputs */
/** @typedef {{}} System_Guide_Discord_Bot_Step_1Inputs */
/** @typedef {{}} System_Guide_Discord_Bot_Step_2Inputs */
/** @typedef {{}} System_Guide_Discord_Bot_Step_3Inputs */
/** @typedef {{}} System_Guide_Discord_Bot_Step_4Inputs */
/** @typedef {{}} System_Guide_Discord_Step_1Inputs */
/** @typedef {{}} System_Guide_Discord_Step_2Inputs */
/** @typedef {{}} System_Guide_Discord_Step_3Inputs */
/** @typedef {{}} System_Guide_Facebook_Step_1Inputs */
/** @typedef {{}} System_Guide_Facebook_Step_2Inputs */
/** @typedef {{}} System_Guide_Facebook_Step_3Inputs */
/** @typedef {{ deletionUrl: NonNullable<unknown> }} System_Guide_Facebook_Step_4Inputs */
/** @typedef {{ deauthorizeUrl: NonNullable<unknown> }} System_Guide_Facebook_Step_5Inputs */
/** @typedef {{}} System_Guide_Facebook_Step_6Inputs */
/** @typedef {{}} System_Guide_Instagram_Step_1Inputs */
/** @typedef {{}} System_Guide_Instagram_Step_2Inputs */
/** @typedef {{}} System_Guide_Instagram_Step_3Inputs */
/** @typedef {{ deauthorizeUrl: NonNullable<unknown>, deletionUrl: NonNullable<unknown> }} System_Guide_Instagram_Step_4Inputs */
/** @typedef {{}} System_Guide_Instagram_Step_5Inputs */
/** @typedef {{}} System_Guide_Instagram_Step_6Inputs */
/** @typedef {{}} System_Guide_Linkedin_Step_1Inputs */
/** @typedef {{}} System_Guide_Linkedin_Step_2Inputs */
/** @typedef {{}} System_Guide_Linkedin_Step_3Inputs */
/** @typedef {{}} System_Guide_Linkedin_Step_4Inputs */
/** @typedef {{}} System_Guide_Linkedin_Step_5Inputs */
/** @typedef {{ site: NonNullable<unknown> }} System_Guide_Open_SiteInputs */
/** @typedef {{}} System_Guide_Pinterest_Step_1Inputs */
/** @typedef {{}} System_Guide_Pinterest_Step_2Inputs */
/** @typedef {{}} System_Guide_Pinterest_Step_3Inputs */
/** @typedef {{}} System_Guide_Pinterest_Step_4Inputs */
/** @typedef {{}} System_Guide_Pinterest_Step_5Inputs */
/** @typedef {{}} System_Guide_ScopesInputs */
/** @typedef {{}} System_Guide_Steps_TitleInputs */
/** @typedef {{}} System_Guide_Threads_Step_1Inputs */
/** @typedef {{}} System_Guide_Threads_Step_2Inputs */
/** @typedef {{}} System_Guide_Threads_Step_3Inputs */
/** @typedef {{ deauthorizeUrl: NonNullable<unknown>, deletionUrl: NonNullable<unknown> }} System_Guide_Threads_Step_4Inputs */
/** @typedef {{}} System_Guide_Threads_Step_5Inputs */
/** @typedef {{}} System_Guide_Threads_Step_6Inputs */
/** @typedef {{}} System_Guide_Tiktok_Step_1Inputs */
/** @typedef {{}} System_Guide_Tiktok_Step_2Inputs */
/** @typedef {{}} System_Guide_Tiktok_Step_3Inputs */
/** @typedef {{}} System_Guide_Tiktok_Step_4Inputs */
/** @typedef {{}} System_Guide_Tiktok_Step_5Inputs */
/** @typedef {{}} System_Guide_Tiktok_Step_6Inputs */
/** @typedef {{}} System_Guide_Tiktok_Step_7Inputs */
/** @typedef {{}} System_Guide_Tiktok_Step_8Inputs */
/** @typedef {{}} System_Guide_X_Com_Step_1Inputs */
/** @typedef {{}} System_Guide_X_Com_Step_2Inputs */
/** @typedef {{}} System_Guide_X_Com_Step_3Inputs */
/** @typedef {{}} System_Guide_Youtube_Step_1Inputs */
/** @typedef {{}} System_Guide_Youtube_Step_2Inputs */
/** @typedef {{}} System_Guide_Youtube_Step_3Inputs */
/** @typedef {{}} System_Guide_Youtube_Step_4Inputs */
/** @typedef {{}} System_Guide_Youtube_Step_5Inputs */
/** @typedef {{}} System_Guide_Youtube_Step_6Inputs */
/** @typedef {{}} System_Incident_App_Credentials_InvalidInputs */
/** @typedef {{}} System_Incident_App_SuspendedInputs */
/** @typedef {{ count: NonNullable<unknown> }} System_Incident_OccurrencesInputs */
/** @typedef {{}} System_Incident_OpenInputs */
/** @typedef {{}} System_Incident_Provider_OutageInputs */
/** @typedef {{}} System_Incident_Rate_Limited_AppInputs */
/** @typedef {{ when: NonNullable<unknown> }} System_Incident_ResolvedInputs */
/** @typedef {{ first: NonNullable<unknown>, last: NonNullable<unknown> }} System_Incident_SeenInputs */
/** @typedef {{}} System_Incident_Tier_Not_EnrolledInputs */
/** @typedef {{}} System_Incidents_EmptyInputs */
/** @typedef {{}} System_Incidents_TitleInputs */
/** @typedef {{}} System_Network_BackInputs */
/** @typedef {{}} System_Network_ConnectInputs */
/** @typedef {{}} System_Network_StatusInputs */
/** @typedef {{}} System_Network_TitleInputs */
/** @typedef {{}} System_Network_UnknownInputs */
/** @typedef {{}} System_Networks_IntroInputs */
/** @typedef {{}} System_Networks_Open_GuideInputs */
/** @typedef {{}} System_Networks_OthersInputs */
/** @typedef {{}} System_Networks_TitleInputs */
/** @typedef {{}} System_No_DataInputs */
/** @typedef {{}} System_OkInputs */
/** @typedef {{}} System_Provider_App_ActiveInputs */
/** @typedef {{}} System_Provider_App_DisabledInputs */
/** @typedef {{}} System_Provider_App_MisconfiguredInputs */
/** @typedef {{}} System_Provider_App_NoneInputs */
/** @typedef {{}} System_Provider_App_Own_AppsInputs */
/** @typedef {{}} System_Provider_App_UnfinishedInputs */
/** @typedef {{}} System_Provider_App_Workspace_AppsInputs */
/** @typedef {{}} System_Provider_Apps_EmptyInputs */
/** @typedef {{}} System_Provider_Apps_TitleInputs */
/** @typedef {{}} System_Remove_HintInputs */
/** @typedef {{}} System_Remove_TitleInputs */
/** @typedef {{}} System_Repair_AddressInputs */
/** @typedef {{}} System_Repair_KeyInputs */
/** @typedef {{}} System_Repair_SecretInputs */
/** @typedef {{}} System_Repair_TitleInputs */
/** @typedef {{}} System_Secret_HintInputs */
/** @typedef {{}} System_Secret_TitleInputs */
/** @typedef {{}} System_Slo_DayInputs */
/** @typedef {{}} System_Slo_DuplicatesInputs */
/** @typedef {{}} System_Slo_On_TimeInputs */
/** @typedef {{}} System_Slo_TitleInputs */
/** @typedef {{ count: NonNullable<unknown> }} System_Slo_TotalInputs */
/** @typedef {{}} System_Slo_UnconfirmedInputs */
/** @typedef {{}} System_Slo_WeekInputs */
/** @typedef {{}} System_Target_MetInputs */
/** @typedef {{}} System_Target_MissedInputs */
/** @typedef {{}} System_TitleInputs */
import * as __en from "./en.js"
import * as __sk from "./sk.js"
import * as __cs from "./cs.js"
/**
* | output |
* | --- |
* | "Upgrade now" |
*
* @param {System_Api_CriticalInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_api_critical = /** @type {((inputs?: System_Api_CriticalInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Api_CriticalInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_api_critical(inputs)
	if (locale === "cs") return __cs.system_api_critical(inputs)
	return __en.system_api_critical(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} day left" |
* | * | "{count} days left" |
*
* @param {System_Api_Days_LeftInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_api_days_left = /** @type {((inputs: System_Api_Days_LeftInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Api_Days_LeftInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_api_days_left(inputs)
	if (locale === "cs") return __cs.system_api_days_left(inputs)
	return __en.system_api_days_left(inputs)
});
/**
* | output |
* | --- |
* | "Support has ended" |
*
* @param {System_Api_EndedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_api_ended = /** @type {((inputs?: System_Api_EndedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Api_EndedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_api_ended(inputs)
	if (locale === "cs") return __cs.system_api_ended(inputs)
	return __en.system_api_ended(inputs)
});
/**
* | output |
* | --- |
* | "No end date announced" |
*
* @param {System_Api_No_SunsetInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_api_no_sunset = /** @type {((inputs?: System_Api_No_SunsetInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Api_No_SunsetInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_api_no_sunset(inputs)
	if (locale === "cs") return __cs.system_api_no_sunset(inputs)
	return __en.system_api_no_sunset(inputs)
});
/**
* | output |
* | --- |
* | "Support ends {date}" |
*
* @param {System_Api_SunsetInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_api_sunset = /** @type {((inputs: System_Api_SunsetInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Api_SunsetInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_api_sunset(inputs)
	if (locale === "cs") return __cs.system_api_sunset(inputs)
	return __en.system_api_sunset(inputs)
});
/**
* | output |
* | --- |
* | "Network API versions" |
*
* @param {System_Api_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_api_title = /** @type {((inputs?: System_Api_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Api_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_api_title(inputs)
	if (locale === "cs") return __cs.system_api_title(inputs)
	return __en.system_api_title(inputs)
});
/**
* | output |
* | --- |
* | "Version {version}" |
*
* @param {System_Api_VersionInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_api_version = /** @type {((inputs: System_Api_VersionInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Api_VersionInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_api_version(inputs)
	if (locale === "cs") return __cs.system_api_version(inputs)
	return __en.system_api_version(inputs)
});
/**
* | output |
* | --- |
* | "Upgrade soon" |
*
* @param {System_Api_WarnInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_api_warn = /** @type {((inputs?: System_Api_WarnInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Api_WarnInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_api_warn(inputs)
	if (locale === "cs") return __cs.system_api_warn(inputs)
	return __en.system_api_warn(inputs)
});
/**
* | output |
* | --- |
* | "The separate part of Kronaut that will handle stored passwords and keys." |
*
* @param {System_Broker_AboutInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_broker_about = /** @type {((inputs?: System_Broker_AboutInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Broker_AboutInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_broker_about(inputs)
	if (locale === "cs") return __cs.system_broker_about(inputs)
	return __en.system_broker_about(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut can't reach the broker. Check on the server that its container is running and read its log: {command}" |
*
* @param {System_Broker_FixInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_broker_fix = /** @type {((inputs: System_Broker_FixInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Broker_FixInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_broker_fix(inputs)
	if (locale === "cs") return __cs.system_broker_fix(inputs)
	return __en.system_broker_fix(inputs)
});
/**
* | output |
* | --- |
* | "Not answering" |
*
* @param {System_Broker_Not_AnsweringInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_broker_not_answering = /** @type {((inputs?: System_Broker_Not_AnsweringInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Broker_Not_AnsweringInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_broker_not_answering(inputs)
	if (locale === "cs") return __cs.system_broker_not_answering(inputs)
	return __en.system_broker_not_answering(inputs)
});
/**
* | output |
* | --- |
* | "Broker" |
*
* @param {System_Broker_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_broker_title = /** @type {((inputs?: System_Broker_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Broker_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_broker_title(inputs)
	if (locale === "cs") return __cs.system_broker_title(inputs)
	return __en.system_broker_title(inputs)
});
/**
* | output |
* | --- |
* | "Not reachable" |
*
* @param {System_Broker_UnreachableInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_broker_unreachable = /** @type {((inputs?: System_Broker_UnreachableInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Broker_UnreachableInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_broker_unreachable(inputs)
	if (locale === "cs") return __cs.system_broker_unreachable(inputs)
	return __en.system_broker_unreachable(inputs)
});
/**
* | output |
* | --- |
* | "Took {duration}" |
*
* @param {System_Cron_DurationInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_cron_duration = /** @type {((inputs: System_Cron_DurationInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Cron_DurationInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_cron_duration(inputs)
	if (locale === "cs") return __cs.system_cron_duration(inputs)
	return __en.system_cron_duration(inputs)
});
/**
* | output |
* | --- |
* | "Failed" |
*
* @param {System_Cron_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_cron_failed = /** @type {((inputs?: System_Cron_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Cron_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_cron_failed(inputs)
	if (locale === "cs") return __cs.system_cron_failed(inputs)
	return __en.system_cron_failed(inputs)
});
/**
* | output |
* | --- |
* | "Last started {when}" |
*
* @param {System_Cron_Last_RunInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_cron_last_run = /** @type {((inputs: System_Cron_Last_RunInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Cron_Last_RunInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_cron_last_run(inputs)
	if (locale === "cs") return __cs.system_cron_last_run(inputs)
	return __en.system_cron_last_run(inputs)
});
/**
* | output |
* | --- |
* | "Never ran" |
*
* @param {System_Cron_NeverInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_cron_never = /** @type {((inputs?: System_Cron_NeverInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Cron_NeverInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_cron_never(inputs)
	if (locale === "cs") return __cs.system_cron_never(inputs)
	return __en.system_cron_never(inputs)
});
/**
* | output |
* | --- |
* | "Running" |
*
* @param {System_Cron_RunningInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_cron_running = /** @type {((inputs?: System_Cron_RunningInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Cron_RunningInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_cron_running(inputs)
	if (locale === "cs") return __cs.system_cron_running(inputs)
	return __en.system_cron_running(inputs)
});
/**
* | output |
* | --- |
* | "Overdue" |
*
* @param {System_Cron_StaleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_cron_stale = /** @type {((inputs?: System_Cron_StaleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Cron_StaleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_cron_stale(inputs)
	if (locale === "cs") return __cs.system_cron_stale(inputs)
	return __en.system_cron_stale(inputs)
});
/**
* | output |
* | --- |
* | "Background jobs" |
*
* @param {System_Cron_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_cron_title = /** @type {((inputs?: System_Cron_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Cron_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_cron_title(inputs)
	if (locale === "cs") return __cs.system_cron_title(inputs)
	return __en.system_cron_title(inputs)
});
/**
* | output |
* | --- |
* | "Damaged or missing: {count}" |
*
* @param {System_Files_DamagedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_files_damaged = /** @type {((inputs: System_Files_DamagedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Files_DamagedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_files_damaged(inputs)
	if (locale === "cs") return __cs.system_files_damaged(inputs)
	return __en.system_files_damaged(inputs)
});
/**
* | output |
* | --- |
* | "Every file that isn't damaged is encrypted with media key {version}." |
*
* @param {System_Files_EncryptedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_files_encrypted = /** @type {((inputs: System_Files_EncryptedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Files_EncryptedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_files_encrypted(inputs)
	if (locale === "cs") return __cs.system_files_encrypted(inputs)
	return __en.system_files_encrypted(inputs)
});
/**
* | output |
* | --- |
* | "Not every file is encrypted with media key {version} yet. Kronaut goes on with it every day. The last result is under Background jobs, at media_encrypt." |
*
* @param {System_Files_EncryptingInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_files_encrypting = /** @type {((inputs: System_Files_EncryptingInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Files_EncryptingInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_files_encrypting(inputs)
	if (locale === "cs") return __cs.system_files_encrypting(inputs)
	return __en.system_files_encrypting(inputs)
});
/**
* | output |
* | --- |
* | "The last look at the stored files failed or is overdue, so there may be more damaged files than you see here. The reason is under Background jobs, at media_c..." |
*
* @param {System_Files_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_files_failed = /** @type {((inputs?: System_Files_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Files_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_files_failed(inputs)
	if (locale === "cs") return __cs.system_files_failed(inputs)
	return __en.system_files_failed(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "In {count} workspace, first found {when}" |
* | * | "In {count} workspaces, first found {when}" |
*
* @param {System_Files_FoundInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_files_found = /** @type {((inputs: System_Files_FoundInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Files_FoundInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_files_found(inputs)
	if (locale === "cs") return __cs.system_files_found(inputs)
	return __en.system_files_found(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut has found no damaged or missing file. It reads every file once a week." |
*
* @param {System_Files_GoodInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_files_good = /** @type {((inputs?: System_Files_GoodInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Files_GoodInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_files_good(inputs)
	if (locale === "cs") return __cs.system_files_good(inputs)
	return __en.system_files_good(inputs)
});
/**
* | output |
* | --- |
* | "Without this key nobody can open the files. After each new key, put a copy of the folder secrets/ in a safe place outside this server." |
*
* @param {System_Files_Key_CopyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_files_key_copy = /** @type {((inputs?: System_Files_Key_CopyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Files_Key_CopyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_files_key_copy(inputs)
	if (locale === "cs") return __cs.system_files_key_copy(inputs)
	return __en.system_files_key_copy(inputs)
});
/**
* | output |
* | --- |
* | "Brand logos" |
*
* @param {System_Files_LogoInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_files_logo = /** @type {((inputs?: System_Files_LogoInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Files_LogoInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_files_logo(inputs)
	if (locale === "cs") return __cs.system_files_logo(inputs)
	return __en.system_files_logo(inputs)
});
/**
* | output |
* | --- |
* | "Upload the logo again in Settings → Brands." |
*
* @param {System_Files_Logo_FixInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_files_logo_fix = /** @type {((inputs?: System_Files_Logo_FixInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Files_Logo_FixInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_files_logo_fix(inputs)
	if (locale === "cs") return __cs.system_files_logo_fix(inputs)
	return __en.system_files_logo_fix(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut hasn't read the stored files yet. It starts within a day." |
*
* @param {System_Files_NeverInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_files_never = /** @type {((inputs?: System_Files_NeverInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Files_NeverInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_files_never(inputs)
	if (locale === "cs") return __cs.system_files_never(inputs)
	return __en.system_files_never(inputs)
});
/**
* | output |
* | --- |
* | "Images and videos" |
*
* @param {System_Files_OriginalInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_files_original = /** @type {((inputs?: System_Files_OriginalInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Files_OriginalInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_files_original(inputs)
	if (locale === "cs") return __cs.system_files_original(inputs)
	return __en.system_files_original(inputs)
});
/**
* | output |
* | --- |
* | "The workspace's media library shows which ones. Adding the same file to a post again puts it back." |
*
* @param {System_Files_Original_FixInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_files_original_fix = /** @type {((inputs?: System_Files_Original_FixInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Files_Original_FixInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_files_original_fix(inputs)
	if (locale === "cs") return __cs.system_files_original_fix(inputs)
	return __en.system_files_original_fix(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut is reading the stored files right now." |
*
* @param {System_Files_RunningInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_files_running = /** @type {((inputs?: System_Files_RunningInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Files_RunningInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_files_running(inputs)
	if (locale === "cs") return __cs.system_files_running(inputs)
	return __en.system_files_running(inputs)
});
/**
* | output |
* | --- |
* | "Video thumbnails" |
*
* @param {System_Files_ThumbnailInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_files_thumbnail = /** @type {((inputs?: System_Files_ThumbnailInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Files_ThumbnailInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_files_thumbnail(inputs)
	if (locale === "cs") return __cs.system_files_thumbnail(inputs)
	return __en.system_files_thumbnail(inputs)
});
/**
* | output |
* | --- |
* | "Kronaut makes a thumbnail again once the file of its video is good." |
*
* @param {System_Files_Thumbnail_FixInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_files_thumbnail_fix = /** @type {((inputs?: System_Files_Thumbnail_FixInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Files_Thumbnail_FixInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_files_thumbnail_fix(inputs)
	if (locale === "cs") return __cs.system_files_thumbnail_fix(inputs)
	return __en.system_files_thumbnail_fix(inputs)
});
/**
* | output |
* | --- |
* | "Stored files" |
*
* @param {System_Files_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_files_title = /** @type {((inputs?: System_Files_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Files_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_files_title(inputs)
	if (locale === "cs") return __cs.system_files_title(inputs)
	return __en.system_files_title(inputs)
});
/**
* | output |
* | --- |
* | "It waits for the final deletion of a closed workspace." |
*
* @param {System_Files_Waits_Closed_WorkspaceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_files_waits_closed_workspace = /** @type {((inputs?: System_Files_Waits_Closed_WorkspaceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Files_Waits_Closed_WorkspaceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_files_waits_closed_workspace(inputs)
	if (locale === "cs") return __cs.system_files_waits_closed_workspace(inputs)
	return __en.system_files_waits_closed_workspace(inputs)
});
/**
* | output |
* | --- |
* | "It waits for a missing file, which may still come back. One that stays missing for 7 days no longer holds it up." |
*
* @param {System_Files_Waits_Missing_FileInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_files_waits_missing_file = /** @type {((inputs?: System_Files_Waits_Missing_FileInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Files_Waits_Missing_FileInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_files_waits_missing_file(inputs)
	if (locale === "cs") return __cs.system_files_waits_missing_file(inputs)
	return __en.system_files_waits_missing_file(inputs)
});
/**
* | output |
* | --- |
* | "It waits for an upload or an export from before. Those go by themselves." |
*
* @param {System_Files_Waits_Temporary_FileInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_files_waits_temporary_file = /** @type {((inputs?: System_Files_Waits_Temporary_FileInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Files_Waits_Temporary_FileInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_files_waits_temporary_file(inputs)
	if (locale === "cs") return __cs.system_files_waits_temporary_file(inputs)
	return __en.system_files_waits_temporary_file(inputs)
});
/**
* | output |
* | --- |
* | "The files of a workspace couldn't be read. The log of the service app says why." |
*
* @param {System_Files_Waits_Unread_WorkspaceInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_files_waits_unread_workspace = /** @type {((inputs?: System_Files_Waits_Unread_WorkspaceInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Files_Waits_Unread_WorkspaceInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_files_waits_unread_workspace(inputs)
	if (locale === "cs") return __cs.system_files_waits_unread_workspace(inputs)
	return __en.system_files_waits_unread_workspace(inputs)
});
/**
* | output |
* | --- |
* | "Bluesky needs no developer app: the network reads Kronaut's client description from this server. KRONAUT_PUBLIC_URL must be a public HTTPS address with no po..." |
*
* @param {System_Guide_Bluesky_Step_1Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_bluesky_step_1 = /** @type {((inputs?: System_Guide_Bluesky_Step_1Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Bluesky_Step_1Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_bluesky_step_1(inputs)
	if (locale === "cs") return __cs.system_guide_bluesky_step_1(inputs)
	return __en.system_guide_bluesky_step_1(inputs)
});
/**
* | output |
* | --- |
* | "Callback URL" |
*
* @param {System_Guide_CallbackInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_callback = /** @type {((inputs?: System_Guide_CallbackInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_CallbackInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_callback(inputs)
	if (locale === "cs") return __cs.system_guide_callback(inputs)
	return __en.system_guide_callback(inputs)
});
/**
* | output |
* | --- |
* | "Only accounts you own or manage can connect until the network approves the app in its App Review." |
*
* @param {System_Guide_Caveat_App_ReviewInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_caveat_app_review = /** @type {((inputs?: System_Guide_Caveat_App_ReviewInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Caveat_App_ReviewInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_caveat_app_review(inputs)
	if (locale === "cs") return __cs.system_guide_caveat_app_review(inputs)
	return __en.system_guide_caveat_app_review(inputs)
});
/**
* | output |
* | --- |
* | "To take the app live, the network asks for a business that has passed its Business Verification." |
*
* @param {System_Guide_Caveat_Business_VerificationInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_caveat_business_verification = /** @type {((inputs?: System_Guide_Caveat_Business_VerificationInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Caveat_Business_VerificationInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_caveat_business_verification(inputs)
	if (locale === "cs") return __cs.system_guide_caveat_business_verification(inputs)
	return __en.system_guide_caveat_business_verification(inputs)
});
/**
* | output |
* | --- |
* | "Checked {date}" |
*
* @param {System_Guide_Caveat_CheckedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_caveat_checked = /** @type {((inputs: System_Guide_Caveat_CheckedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Caveat_CheckedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_caveat_checked(inputs)
	if (locale === "cs") return __cs.system_guide_caveat_checked(inputs)
	return __en.system_guide_caveat_checked(inputs)
});
/**
* | output |
* | --- |
* | "The network gives API access only to a registered company or other legal entity." |
*
* @param {System_Guide_Caveat_Legal_EntityInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_caveat_legal_entity = /** @type {((inputs?: System_Guide_Caveat_Legal_EntityInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Caveat_Legal_EntityInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_caveat_legal_entity(inputs)
	if (locale === "cs") return __cs.system_guide_caveat_legal_entity(inputs)
	return __en.system_guide_caveat_legal_entity(inputs)
});
/**
* | output |
* | --- |
* | "The network says newly created apps can't use the login Kronaut needs. If your app's setup doesn't offer it, you can't connect an account yet." |
*
* @param {System_Guide_Caveat_Login_AvailabilityInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_caveat_login_availability = /** @type {((inputs?: System_Guide_Caveat_Login_AvailabilityInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Caveat_Login_AvailabilityInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_caveat_login_availability(inputs)
	if (locale === "cs") return __cs.system_guide_caveat_login_availability(inputs)
	return __en.system_guide_caveat_login_availability(inputs)
});
/**
* | output |
* | --- |
* | "The network bills the app's developer account for API use. Add credit there before you publish." |
*
* @param {System_Guide_Caveat_Paid_UsageInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_caveat_paid_usage = /** @type {((inputs?: System_Guide_Caveat_Paid_UsageInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Caveat_Paid_UsageInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_caveat_paid_usage(inputs)
	if (locale === "cs") return __cs.system_guide_caveat_paid_usage(inputs)
	return __en.system_guide_caveat_paid_usage(inputs)
});
/**
* | output |
* | --- |
* | "While the app is in test mode, the network ends sign-ins after a few days and every channel has to reconnect." |
*
* @param {System_Guide_Caveat_Test_Mode_Token_ExpiryInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_caveat_test_mode_token_expiry = /** @type {((inputs?: System_Guide_Caveat_Test_Mode_Token_ExpiryInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Caveat_Test_Mode_Token_ExpiryInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_caveat_test_mode_token_expiry(inputs)
	if (locale === "cs") return __cs.system_guide_caveat_test_mode_token_expiry(inputs)
	return __en.system_guide_caveat_test_mode_token_expiry(inputs)
});
/**
* | output |
* | --- |
* | "The network reviews the app before it gives you its ID and secret. After approval the app starts with trial access, and posts it creates are visible only to ..." |
*
* @param {System_Guide_Caveat_Trial_AccessInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_caveat_trial_access = /** @type {((inputs?: System_Guide_Caveat_Trial_AccessInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Caveat_Trial_AccessInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_caveat_trial_access(inputs)
	if (locale === "cs") return __cs.system_guide_caveat_trial_access(inputs)
	return __en.system_guide_caveat_trial_access(inputs)
});
/**
* | output |
* | --- |
* | "Before you start" |
*
* @param {System_Guide_CaveatsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_caveats = /** @type {((inputs?: System_Guide_CaveatsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_CaveatsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_caveats(inputs)
	if (locale === "cs") return __cs.system_guide_caveats(inputs)
	return __en.system_guide_caveats(inputs)
});
/**
* | output |
* | --- |
* | "Register the app on the server" |
*
* @param {System_Guide_CommandInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_command = /** @type {((inputs?: System_Guide_CommandInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_CommandInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_command(inputs)
	if (locale === "cs") return __cs.system_guide_command(inputs)
	return __en.system_guide_command(inputs)
});
/**
* | output |
* | --- |
* | "Run it in the folder with compose.yaml." |
*
* @param {System_Guide_Command_FolderInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_command_folder = /** @type {((inputs?: System_Guide_Command_FolderInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Command_FolderInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_command_folder(inputs)
	if (locale === "cs") return __cs.system_guide_command_folder(inputs)
	return __en.system_guide_command_folder(inputs)
});
/**
* | output |
* | --- |
* | "Run it in the folder with compose.yaml, with the secret in the environment variable the command names. The command never contains the secret." |
*
* @param {System_Guide_Command_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_command_hint = /** @type {((inputs?: System_Guide_Command_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Command_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_command_hint(inputs)
	if (locale === "cs") return __cs.system_guide_command_hint(inputs)
	return __en.system_guide_command_hint(inputs)
});
/**
* | output |
* | --- |
* | "Copied." |
*
* @param {System_Guide_CopiedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_copied = /** @type {((inputs?: System_Guide_CopiedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_CopiedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_copied(inputs)
	if (locale === "cs") return __cs.system_guide_copied(inputs)
	return __en.system_guide_copied(inputs)
});
/**
* | output |
* | --- |
* | "Copy callback URL" |
*
* @param {System_Guide_Copy_CallbackInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_copy_callback = /** @type {((inputs?: System_Guide_Copy_CallbackInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Copy_CallbackInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_copy_callback(inputs)
	if (locale === "cs") return __cs.system_guide_copy_callback(inputs)
	return __en.system_guide_copy_callback(inputs)
});
/**
* | output |
* | --- |
* | "Copy command" |
*
* @param {System_Guide_Copy_CommandInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_copy_command = /** @type {((inputs?: System_Guide_Copy_CommandInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Copy_CommandInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_copy_command(inputs)
	if (locale === "cs") return __cs.system_guide_copy_command(inputs)
	return __en.system_guide_copy_command(inputs)
});
/**
* | output |
* | --- |
* | "Couldn't copy." |
*
* @param {System_Guide_Copy_FailedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_copy_failed = /** @type {((inputs?: System_Guide_Copy_FailedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Copy_FailedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_copy_failed(inputs)
	if (locale === "cs") return __cs.system_guide_copy_failed(inputs)
	return __en.system_guide_copy_failed(inputs)
});
/**
* | output |
* | --- |
* | "Use the same application as the Discord channel, or create one in the Discord Developer Portal with \"Create App\"." |
*
* @param {System_Guide_Discord_Bot_Step_1Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_discord_bot_step_1 = /** @type {((inputs?: System_Guide_Discord_Bot_Step_1Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Discord_Bot_Step_1Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_discord_bot_step_1(inputs)
	if (locale === "cs") return __cs.system_guide_discord_bot_step_1(inputs)
	return __en.system_guide_discord_bot_step_1(inputs)
});
/**
* | output |
* | --- |
* | "Under OAuth2, add the callback URL below to Redirects. It differs from the Discord channel's callback URL, so an application used for both has both." |
*
* @param {System_Guide_Discord_Bot_Step_2Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_discord_bot_step_2 = /** @type {((inputs?: System_Guide_Discord_Bot_Step_2Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Discord_Bot_Step_2Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_discord_bot_step_2(inputs)
	if (locale === "cs") return __cs.system_guide_discord_bot_step_2(inputs)
	return __en.system_guide_discord_bot_step_2(inputs)
});
/**
* | output |
* | --- |
* | "Under Bot, select \"Reset Token\" and copy the token. In the bot's settings, require the OAuth2 code grant. Kronaut asks for the bot's channel permissions itse..." |
*
* @param {System_Guide_Discord_Bot_Step_3Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_discord_bot_step_3 = /** @type {((inputs?: System_Guide_Discord_Bot_Step_3Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Discord_Bot_Step_3Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_discord_bot_step_3(inputs)
	if (locale === "cs") return __cs.system_guide_discord_bot_step_3(inputs)
	return __en.system_guide_discord_bot_step_3(inputs)
});
/**
* | output |
* | --- |
* | "Copy the Client ID and Client Secret from OAuth2 and run the command below on the server, with the token in DISCORD_BOT_TOKEN." |
*
* @param {System_Guide_Discord_Bot_Step_4Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_discord_bot_step_4 = /** @type {((inputs?: System_Guide_Discord_Bot_Step_4Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Discord_Bot_Step_4Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_discord_bot_step_4(inputs)
	if (locale === "cs") return __cs.system_guide_discord_bot_step_4(inputs)
	return __en.system_guide_discord_bot_step_4(inputs)
});
/**
* | output |
* | --- |
* | "In the Discord Developer Portal, select \"Create App\", name the application and select Create." |
*
* @param {System_Guide_Discord_Step_1Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_discord_step_1 = /** @type {((inputs?: System_Guide_Discord_Step_1Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Discord_Step_1Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_discord_step_1(inputs)
	if (locale === "cs") return __cs.system_guide_discord_step_1(inputs)
	return __en.system_guide_discord_step_1(inputs)
});
/**
* | output |
* | --- |
* | "Under OAuth2, add the callback URL below to Redirects." |
*
* @param {System_Guide_Discord_Step_2Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_discord_step_2 = /** @type {((inputs?: System_Guide_Discord_Step_2Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Discord_Step_2Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_discord_step_2(inputs)
	if (locale === "cs") return __cs.system_guide_discord_step_2(inputs)
	return __en.system_guide_discord_step_2(inputs)
});
/**
* | output |
* | --- |
* | "Copy the Client ID and Client Secret from OAuth2 and run the command below on the server." |
*
* @param {System_Guide_Discord_Step_3Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_discord_step_3 = /** @type {((inputs?: System_Guide_Discord_Step_3Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Discord_Step_3Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_discord_step_3(inputs)
	if (locale === "cs") return __cs.system_guide_discord_step_3(inputs)
	return __en.system_guide_discord_step_3(inputs)
});
/**
* | output |
* | --- |
* | "In Meta for Developers, create an app with the use case \"Manage everything on your Page\"." |
*
* @param {System_Guide_Facebook_Step_1Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_facebook_step_1 = /** @type {((inputs?: System_Guide_Facebook_Step_1Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Facebook_Step_1Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_facebook_step_1(inputs)
	if (locale === "cs") return __cs.system_guide_facebook_step_1(inputs)
	return __en.system_guide_facebook_step_1(inputs)
});
/**
* | output |
* | --- |
* | "In the Dashboard, open \"Customize the Manage everything on your Page use case\" and add each permission listed below." |
*
* @param {System_Guide_Facebook_Step_2Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_facebook_step_2 = /** @type {((inputs?: System_Guide_Facebook_Step_2Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Facebook_Step_2Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_facebook_step_2(inputs)
	if (locale === "cs") return __cs.system_guide_facebook_step_2(inputs)
	return __en.system_guide_facebook_step_2(inputs)
});
/**
* | output |
* | --- |
* | "Under Facebook Login for Business, open Settings and add the callback URL below as a redirect URI. It must match exactly." |
*
* @param {System_Guide_Facebook_Step_3Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_facebook_step_3 = /** @type {((inputs?: System_Guide_Facebook_Step_3Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Facebook_Step_3Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_facebook_step_3(inputs)
	if (locale === "cs") return __cs.system_guide_facebook_step_3(inputs)
	return __en.system_guide_facebook_step_3(inputs)
});
/**
* | output |
* | --- |
* | "In the app's basic settings, set the Data Deletion Request URL to {deletionUrl}. Meta asks for it before you can publish the app." |
*
* @param {System_Guide_Facebook_Step_4Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_facebook_step_4 = /** @type {((inputs: System_Guide_Facebook_Step_4Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Facebook_Step_4Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_facebook_step_4(inputs)
	if (locale === "cs") return __cs.system_guide_facebook_step_4(inputs)
	return __en.system_guide_facebook_step_4(inputs)
});
/**
* | output |
* | --- |
* | "Where the app's login settings offer a deauthorize callback URL, set it to {deauthorizeUrl}." |
*
* @param {System_Guide_Facebook_Step_5Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_facebook_step_5 = /** @type {((inputs: System_Guide_Facebook_Step_5Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Facebook_Step_5Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_facebook_step_5(inputs)
	if (locale === "cs") return __cs.system_guide_facebook_step_5(inputs)
	return __en.system_guide_facebook_step_5(inputs)
});
/**
* | output |
* | --- |
* | "Copy the app ID and app secret of this Meta app and run the command below on the server." |
*
* @param {System_Guide_Facebook_Step_6Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_facebook_step_6 = /** @type {((inputs?: System_Guide_Facebook_Step_6Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Facebook_Step_6Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_facebook_step_6(inputs)
	if (locale === "cs") return __cs.system_guide_facebook_step_6(inputs)
	return __en.system_guide_facebook_step_6(inputs)
});
/**
* | output |
* | --- |
* | "In Meta for Developers, open an app that already has Instagram login, or create one with the use case \"Manage messaging & content on Instagram\". Look for \"AP..." |
*
* @param {System_Guide_Instagram_Step_1Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_instagram_step_1 = /** @type {((inputs?: System_Guide_Instagram_Step_1Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Instagram_Step_1Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_instagram_step_1(inputs)
	if (locale === "cs") return __cs.system_guide_instagram_step_1(inputs)
	return __en.system_guide_instagram_step_1(inputs)
});
/**
* | output |
* | --- |
* | "Give the app the permissions listed below." |
*
* @param {System_Guide_Instagram_Step_2Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_instagram_step_2 = /** @type {((inputs?: System_Guide_Instagram_Step_2Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Instagram_Step_2Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_instagram_step_2(inputs)
	if (locale === "cs") return __cs.system_guide_instagram_step_2(inputs)
	return __en.system_guide_instagram_step_2(inputs)
});
/**
* | output |
* | --- |
* | "In \"API setup with Instagram login\", open \"Set up Instagram business login\", then \"Business login settings\". Add the callback URL below under \"OAuth redirect..." |
*
* @param {System_Guide_Instagram_Step_3Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_instagram_step_3 = /** @type {((inputs?: System_Guide_Instagram_Step_3Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Instagram_Step_3Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_instagram_step_3(inputs)
	if (locale === "cs") return __cs.system_guide_instagram_step_3(inputs)
	return __en.system_guide_instagram_step_3(inputs)
});
/**
* | output |
* | --- |
* | "Look at the next two fields first. If they already hold another service's addresses, use a different app, because replacing them cuts that service off from M..." |
*
* @param {System_Guide_Instagram_Step_4Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_instagram_step_4 = /** @type {((inputs: System_Guide_Instagram_Step_4Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Instagram_Step_4Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_instagram_step_4(inputs)
	if (locale === "cs") return __cs.system_guide_instagram_step_4(inputs)
	return __en.system_guide_instagram_step_4(inputs)
});
/**
* | output |
* | --- |
* | "Under App roles, Roles, add each Instagram account as an Instagram Tester. It must be a public professional account. The account accepts the invite on Instag..." |
*
* @param {System_Guide_Instagram_Step_5Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_instagram_step_5 = /** @type {((inputs?: System_Guide_Instagram_Step_5Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Instagram_Step_5Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_instagram_step_5(inputs)
	if (locale === "cs") return __cs.system_guide_instagram_step_5(inputs)
	return __en.system_guide_instagram_step_5(inputs)
});
/**
* | output |
* | --- |
* | "In \"Business login settings\", copy the Instagram app ID and Instagram app secret, not the Meta ones, and run the command below on the server." |
*
* @param {System_Guide_Instagram_Step_6Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_instagram_step_6 = /** @type {((inputs?: System_Guide_Instagram_Step_6Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Instagram_Step_6Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_instagram_step_6(inputs)
	if (locale === "cs") return __cs.system_guide_instagram_step_6(inputs)
	return __en.system_guide_instagram_step_6(inputs)
});
/**
* | output |
* | --- |
* | "LinkedIn asks for a LinkedIn Page when you create the app. If you have none, create one first. Kronaut still posts to members' personal profiles." |
*
* @param {System_Guide_Linkedin_Step_1Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_linkedin_step_1 = /** @type {((inputs?: System_Guide_Linkedin_Step_1Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Linkedin_Step_1Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_linkedin_step_1(inputs)
	if (locale === "cs") return __cs.system_guide_linkedin_step_1(inputs)
	return __en.system_guide_linkedin_step_1(inputs)
});
/**
* | output |
* | --- |
* | "Create the app at linkedin.com/developers/apps/new and choose your Page." |
*
* @param {System_Guide_Linkedin_Step_2Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_linkedin_step_2 = /** @type {((inputs?: System_Guide_Linkedin_Step_2Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Linkedin_Step_2Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_linkedin_step_2(inputs)
	if (locale === "cs") return __cs.system_guide_linkedin_step_2(inputs)
	return __en.system_guide_linkedin_step_2(inputs)
});
/**
* | output |
* | --- |
* | "Under Products, add \"Sign In with LinkedIn using OpenID Connect\" and \"Share on LinkedIn\"." |
*
* @param {System_Guide_Linkedin_Step_3Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_linkedin_step_3 = /** @type {((inputs?: System_Guide_Linkedin_Step_3Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Linkedin_Step_3Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_linkedin_step_3(inputs)
	if (locale === "cs") return __cs.system_guide_linkedin_step_3(inputs)
	return __en.system_guide_linkedin_step_3(inputs)
});
/**
* | output |
* | --- |
* | "Under Auth, add the callback URL below as a redirect URL." |
*
* @param {System_Guide_Linkedin_Step_4Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_linkedin_step_4 = /** @type {((inputs?: System_Guide_Linkedin_Step_4Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Linkedin_Step_4Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_linkedin_step_4(inputs)
	if (locale === "cs") return __cs.system_guide_linkedin_step_4(inputs)
	return __en.system_guide_linkedin_step_4(inputs)
});
/**
* | output |
* | --- |
* | "Copy the Client ID and Client Secret from Auth and run the command below on the server." |
*
* @param {System_Guide_Linkedin_Step_5Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_linkedin_step_5 = /** @type {((inputs?: System_Guide_Linkedin_Step_5Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Linkedin_Step_5Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_linkedin_step_5(inputs)
	if (locale === "cs") return __cs.system_guide_linkedin_step_5(inputs)
	return __en.system_guide_linkedin_step_5(inputs)
});
/**
* | output |
* | --- |
* | "Open {site}" |
*
* @param {System_Guide_Open_SiteInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_open_site = /** @type {((inputs: System_Guide_Open_SiteInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Open_SiteInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_open_site(inputs)
	if (locale === "cs") return __cs.system_guide_open_site(inputs)
	return __en.system_guide_open_site(inputs)
});
/**
* | output |
* | --- |
* | "Sign in to developers.pinterest.com with a business account that has a verified email, and accept the Developer Terms under My apps." |
*
* @param {System_Guide_Pinterest_Step_1Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_pinterest_step_1 = /** @type {((inputs?: System_Guide_Pinterest_Step_1Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Pinterest_Step_1Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_pinterest_step_1(inputs)
	if (locale === "cs") return __cs.system_guide_pinterest_step_1(inputs)
	return __en.system_guide_pinterest_step_1(inputs)
});
/**
* | output |
* | --- |
* | "Select \"Connect app\" and send the request form. Pinterest reviews it and answers by email; the app ID and secret exist only after approval." |
*
* @param {System_Guide_Pinterest_Step_2Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_pinterest_step_2 = /** @type {((inputs?: System_Guide_Pinterest_Step_2Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Pinterest_Step_2Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_pinterest_step_2(inputs)
	if (locale === "cs") return __cs.system_guide_pinterest_step_2(inputs)
	return __en.system_guide_pinterest_step_2(inputs)
});
/**
* | output |
* | --- |
* | "After approval, under My apps, select Manage, then Configure, and add the callback URL below as a redirect URI." |
*
* @param {System_Guide_Pinterest_Step_3Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_pinterest_step_3 = /** @type {((inputs?: System_Guide_Pinterest_Step_3Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Pinterest_Step_3Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_pinterest_step_3(inputs)
	if (locale === "cs") return __cs.system_guide_pinterest_step_3(inputs)
	return __en.system_guide_pinterest_step_3(inputs)
});
/**
* | output |
* | --- |
* | "Copy the app ID and app secret and run the command below on the server." |
*
* @param {System_Guide_Pinterest_Step_4Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_pinterest_step_4 = /** @type {((inputs?: System_Guide_Pinterest_Step_4Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Pinterest_Step_4Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_pinterest_step_4(inputs)
	if (locale === "cs") return __cs.system_guide_pinterest_step_4(inputs)
	return __en.system_guide_pinterest_step_4(inputs)
});
/**
* | output |
* | --- |
* | "To make Pins visible to everyone, request Standard access with Upgrade under My apps. Pinterest asks for a screen recording of the connect flow." |
*
* @param {System_Guide_Pinterest_Step_5Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_pinterest_step_5 = /** @type {((inputs?: System_Guide_Pinterest_Step_5Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Pinterest_Step_5Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_pinterest_step_5(inputs)
	if (locale === "cs") return __cs.system_guide_pinterest_step_5(inputs)
	return __en.system_guide_pinterest_step_5(inputs)
});
/**
* | output |
* | --- |
* | "Permissions Kronaut asks for" |
*
* @param {System_Guide_ScopesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_scopes = /** @type {((inputs?: System_Guide_ScopesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_ScopesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_scopes(inputs)
	if (locale === "cs") return __cs.system_guide_scopes(inputs)
	return __en.system_guide_scopes(inputs)
});
/**
* | output |
* | --- |
* | "Set up the app" |
*
* @param {System_Guide_Steps_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_steps_title = /** @type {((inputs?: System_Guide_Steps_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Steps_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_steps_title(inputs)
	if (locale === "cs") return __cs.system_guide_steps_title(inputs)
	return __en.system_guide_steps_title(inputs)
});
/**
* | output |
* | --- |
* | "In Meta for Developers, create an app with the Threads use case." |
*
* @param {System_Guide_Threads_Step_1Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_threads_step_1 = /** @type {((inputs?: System_Guide_Threads_Step_1Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Threads_Step_1Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_threads_step_1(inputs)
	if (locale === "cs") return __cs.system_guide_threads_step_1(inputs)
	return __en.system_guide_threads_step_1(inputs)
});
/**
* | output |
* | --- |
* | "Under Use cases, open the Threads API use case and add each permission listed below." |
*
* @param {System_Guide_Threads_Step_2Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_threads_step_2 = /** @type {((inputs?: System_Guide_Threads_Step_2Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Threads_Step_2Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_threads_step_2(inputs)
	if (locale === "cs") return __cs.system_guide_threads_step_2(inputs)
	return __en.system_guide_threads_step_2(inputs)
});
/**
* | output |
* | --- |
* | "In the use case's Settings, add the callback URL below under \"Client OAuth Settings\". It must match exactly." |
*
* @param {System_Guide_Threads_Step_3Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_threads_step_3 = /** @type {((inputs?: System_Guide_Threads_Step_3Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Threads_Step_3Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_threads_step_3(inputs)
	if (locale === "cs") return __cs.system_guide_threads_step_3(inputs)
	return __en.system_guide_threads_step_3(inputs)
});
/**
* | output |
* | --- |
* | "In the same settings, set the \"Deauthorize callback URL\" to {deauthorizeUrl} and the \"Data Deletion Requests URL\" to {deletionUrl}." |
*
* @param {System_Guide_Threads_Step_4Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_threads_step_4 = /** @type {((inputs: System_Guide_Threads_Step_4Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Threads_Step_4Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_threads_step_4(inputs)
	if (locale === "cs") return __cs.system_guide_threads_step_4(inputs)
	return __en.system_guide_threads_step_4(inputs)
});
/**
* | output |
* | --- |
* | "Under \"Add or Remove Threads Test Users\", add each Threads account as a Threads Tester. The account accepts the invite in Threads under Account Settings, Web..." |
*
* @param {System_Guide_Threads_Step_5Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_threads_step_5 = /** @type {((inputs?: System_Guide_Threads_Step_5Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Threads_Step_5Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_threads_step_5(inputs)
	if (locale === "cs") return __cs.system_guide_threads_step_5(inputs)
	return __en.system_guide_threads_step_5(inputs)
});
/**
* | output |
* | --- |
* | "Copy the Threads app ID and Threads app secret, not the Meta or Instagram ones, and run the command below on the server." |
*
* @param {System_Guide_Threads_Step_6Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_threads_step_6 = /** @type {((inputs?: System_Guide_Threads_Step_6Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Threads_Step_6Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_threads_step_6(inputs)
	if (locale === "cs") return __cs.system_guide_threads_step_6(inputs)
	return __en.system_guide_threads_step_6(inputs)
});
/**
* | output |
* | --- |
* | "On TikTok for Developers, open Manage apps from your profile icon, select \"Connect an app\" and choose its owner." |
*
* @param {System_Guide_Tiktok_Step_1Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_tiktok_step_1 = /** @type {((inputs?: System_Guide_Tiktok_Step_1Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Tiktok_Step_1Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_tiktok_step_1(inputs)
	if (locale === "cs") return __cs.system_guide_tiktok_step_1(inputs)
	return __en.system_guide_tiktok_step_1(inputs)
});
/**
* | output |
* | --- |
* | "Fill in the Basic information. Under Platforms, choose Web and add your Terms of Service, Privacy Policy and Web URLs; TikTok asks you to verify them before ..." |
*
* @param {System_Guide_Tiktok_Step_2Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_tiktok_step_2 = /** @type {((inputs?: System_Guide_Tiktok_Step_2Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Tiktok_Step_2Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_tiktok_step_2(inputs)
	if (locale === "cs") return __cs.system_guide_tiktok_step_2(inputs)
	return __en.system_guide_tiktok_step_2(inputs)
});
/**
* | output |
* | --- |
* | "Under Products, select \"Add products\" and add Login Kit and Content Posting API. Turn on Direct Post in the Content Posting API settings." |
*
* @param {System_Guide_Tiktok_Step_3Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_tiktok_step_3 = /** @type {((inputs?: System_Guide_Tiktok_Step_3Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Tiktok_Step_3Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_tiktok_step_3(inputs)
	if (locale === "cs") return __cs.system_guide_tiktok_step_3(inputs)
	return __en.system_guide_tiktok_step_3(inputs)
});
/**
* | output |
* | --- |
* | "In Login Kit, add the callback URL below as a Redirect URI." |
*
* @param {System_Guide_Tiktok_Step_4Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_tiktok_step_4 = /** @type {((inputs?: System_Guide_Tiktok_Step_4Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Tiktok_Step_4Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_tiktok_step_4(inputs)
	if (locale === "cs") return __cs.system_guide_tiktok_step_4(inputs)
	return __en.system_guide_tiktok_step_4(inputs)
});
/**
* | output |
* | --- |
* | "Under Scopes, add each permission listed below." |
*
* @param {System_Guide_Tiktok_Step_5Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_tiktok_step_5 = /** @type {((inputs?: System_Guide_Tiktok_Step_5Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Tiktok_Step_5Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_tiktok_step_5(inputs)
	if (locale === "cs") return __cs.system_guide_tiktok_step_5(inputs)
	return __en.system_guide_tiktok_step_5(inputs)
});
/**
* | output |
* | --- |
* | "Under App review, explain how Kronaut uses each product and scope, upload a demo video, select Save and then \"Submit for review\"." |
*
* @param {System_Guide_Tiktok_Step_6Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_tiktok_step_6 = /** @type {((inputs?: System_Guide_Tiktok_Step_6Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Tiktok_Step_6Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_tiktok_step_6(inputs)
	if (locale === "cs") return __cs.system_guide_tiktok_step_6(inputs)
	return __en.system_guide_tiktok_step_6(inputs)
});
/**
* | output |
* | --- |
* | "Copy the Client key and Client secret from Credentials and run the command below on the server." |
*
* @param {System_Guide_Tiktok_Step_7Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_tiktok_step_7 = /** @type {((inputs?: System_Guide_Tiktok_Step_7Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Tiktok_Step_7Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_tiktok_step_7(inputs)
	if (locale === "cs") return __cs.system_guide_tiktok_step_7(inputs)
	return __en.system_guide_tiktok_step_7(inputs)
});
/**
* | output |
* | --- |
* | "To make posts public, the app must pass TikTok's Direct Post audit after review. Until then, posts are visible only to their creator and every posting accoun..." |
*
* @param {System_Guide_Tiktok_Step_8Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_tiktok_step_8 = /** @type {((inputs?: System_Guide_Tiktok_Step_8Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Tiktok_Step_8Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_tiktok_step_8(inputs)
	if (locale === "cs") return __cs.system_guide_tiktok_step_8(inputs)
	return __en.system_guide_tiktok_step_8(inputs)
});
/**
* | output |
* | --- |
* | "In the X developer console, create an app and set up OAuth 2.0 user authentication with the type \"Web App, Automated App or Bot\"." |
*
* @param {System_Guide_X_Com_Step_1Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_x_com_step_1 = /** @type {((inputs?: System_Guide_X_Com_Step_1Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_X_Com_Step_1Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_x_com_step_1(inputs)
	if (locale === "cs") return __cs.system_guide_x_com_step_1(inputs)
	return __en.system_guide_x_com_step_1(inputs)
});
/**
* | output |
* | --- |
* | "Add the callback URL below and give the app read and write permissions." |
*
* @param {System_Guide_X_Com_Step_2Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_x_com_step_2 = /** @type {((inputs?: System_Guide_X_Com_Step_2Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_X_Com_Step_2Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_x_com_step_2(inputs)
	if (locale === "cs") return __cs.system_guide_x_com_step_2(inputs)
	return __en.system_guide_x_com_step_2(inputs)
});
/**
* | output |
* | --- |
* | "Copy the OAuth 2.0 Client ID and Client Secret, not the API key and secret, and run the command below on the server." |
*
* @param {System_Guide_X_Com_Step_3Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_x_com_step_3 = /** @type {((inputs?: System_Guide_X_Com_Step_3Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_X_Com_Step_3Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_x_com_step_3(inputs)
	if (locale === "cs") return __cs.system_guide_x_com_step_3(inputs)
	return __en.system_guide_x_com_step_3(inputs)
});
/**
* | output |
* | --- |
* | "In Google Cloud, create a project and enable the YouTube Data API v3 and the YouTube Analytics API." |
*
* @param {System_Guide_Youtube_Step_1Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_youtube_step_1 = /** @type {((inputs?: System_Guide_Youtube_Step_1Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Youtube_Step_1Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_youtube_step_1(inputs)
	if (locale === "cs") return __cs.system_guide_youtube_step_1(inputs)
	return __en.system_guide_youtube_step_1(inputs)
});
/**
* | output |
* | --- |
* | "Under Google Auth platform, open Branding and select Get Started. Fill in the app information, choose External as the audience, add your contact information ..." |
*
* @param {System_Guide_Youtube_Step_2Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_youtube_step_2 = /** @type {((inputs?: System_Guide_Youtube_Step_2Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Youtube_Step_2Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_youtube_step_2(inputs)
	if (locale === "cs") return __cs.system_guide_youtube_step_2(inputs)
	return __en.system_guide_youtube_step_2(inputs)
});
/**
* | output |
* | --- |
* | "Under Data Access, select \"Add or Remove Scopes\" and add each permission listed below." |
*
* @param {System_Guide_Youtube_Step_3Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_youtube_step_3 = /** @type {((inputs?: System_Guide_Youtube_Step_3Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Youtube_Step_3Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_youtube_step_3(inputs)
	if (locale === "cs") return __cs.system_guide_youtube_step_3(inputs)
	return __en.system_guide_youtube_step_3(inputs)
});
/**
* | output |
* | --- |
* | "Under Clients, select Create Client, choose Web application, add the callback URL below as an authorized redirect URI and select Create." |
*
* @param {System_Guide_Youtube_Step_4Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_youtube_step_4 = /** @type {((inputs?: System_Guide_Youtube_Step_4Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Youtube_Step_4Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_youtube_step_4(inputs)
	if (locale === "cs") return __cs.system_guide_youtube_step_4(inputs)
	return __en.system_guide_youtube_step_4(inputs)
});
/**
* | output |
* | --- |
* | "Under Audience, select Publish app. While the app is in testing, sign-ins expire after 7 days." |
*
* @param {System_Guide_Youtube_Step_5Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_youtube_step_5 = /** @type {((inputs?: System_Guide_Youtube_Step_5Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Youtube_Step_5Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_youtube_step_5(inputs)
	if (locale === "cs") return __cs.system_guide_youtube_step_5(inputs)
	return __en.system_guide_youtube_step_5(inputs)
});
/**
* | output |
* | --- |
* | "Copy the client ID and client secret of that client and run the command below on the server." |
*
* @param {System_Guide_Youtube_Step_6Inputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_guide_youtube_step_6 = /** @type {((inputs?: System_Guide_Youtube_Step_6Inputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Guide_Youtube_Step_6Inputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_guide_youtube_step_6(inputs)
	if (locale === "cs") return __cs.system_guide_youtube_step_6(inputs)
	return __en.system_guide_youtube_step_6(inputs)
});
/**
* | output |
* | --- |
* | "App credentials rejected" |
*
* @param {System_Incident_App_Credentials_InvalidInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_incident_app_credentials_invalid = /** @type {((inputs?: System_Incident_App_Credentials_InvalidInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Incident_App_Credentials_InvalidInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_incident_app_credentials_invalid(inputs)
	if (locale === "cs") return __cs.system_incident_app_credentials_invalid(inputs)
	return __en.system_incident_app_credentials_invalid(inputs)
});
/**
* | output |
* | --- |
* | "App suspended" |
*
* @param {System_Incident_App_SuspendedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_incident_app_suspended = /** @type {((inputs?: System_Incident_App_SuspendedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Incident_App_SuspendedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_incident_app_suspended(inputs)
	if (locale === "cs") return __cs.system_incident_app_suspended(inputs)
	return __en.system_incident_app_suspended(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} occurrence" |
* | * | "{count} occurrences" |
*
* @param {System_Incident_OccurrencesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_incident_occurrences = /** @type {((inputs: System_Incident_OccurrencesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Incident_OccurrencesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_incident_occurrences(inputs)
	if (locale === "cs") return __cs.system_incident_occurrences(inputs)
	return __en.system_incident_occurrences(inputs)
});
/**
* | output |
* | --- |
* | "Open" |
*
* @param {System_Incident_OpenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_incident_open = /** @type {((inputs?: System_Incident_OpenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Incident_OpenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_incident_open(inputs)
	if (locale === "cs") return __cs.system_incident_open(inputs)
	return __en.system_incident_open(inputs)
});
/**
* | output |
* | --- |
* | "Network outage" |
*
* @param {System_Incident_Provider_OutageInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_incident_provider_outage = /** @type {((inputs?: System_Incident_Provider_OutageInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Incident_Provider_OutageInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_incident_provider_outage(inputs)
	if (locale === "cs") return __cs.system_incident_provider_outage(inputs)
	return __en.system_incident_provider_outage(inputs)
});
/**
* | output |
* | --- |
* | "App hit its rate limit" |
*
* @param {System_Incident_Rate_Limited_AppInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_incident_rate_limited_app = /** @type {((inputs?: System_Incident_Rate_Limited_AppInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Incident_Rate_Limited_AppInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_incident_rate_limited_app(inputs)
	if (locale === "cs") return __cs.system_incident_rate_limited_app(inputs)
	return __en.system_incident_rate_limited_app(inputs)
});
/**
* | output |
* | --- |
* | "Resolved {when}" |
*
* @param {System_Incident_ResolvedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_incident_resolved = /** @type {((inputs: System_Incident_ResolvedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Incident_ResolvedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_incident_resolved(inputs)
	if (locale === "cs") return __cs.system_incident_resolved(inputs)
	return __en.system_incident_resolved(inputs)
});
/**
* | output |
* | --- |
* | "First seen {first}, last seen {last}" |
*
* @param {System_Incident_SeenInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_incident_seen = /** @type {((inputs: System_Incident_SeenInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Incident_SeenInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_incident_seen(inputs)
	if (locale === "cs") return __cs.system_incident_seen(inputs)
	return __en.system_incident_seen(inputs)
});
/**
* | output |
* | --- |
* | "API access level missing" |
*
* @param {System_Incident_Tier_Not_EnrolledInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_incident_tier_not_enrolled = /** @type {((inputs?: System_Incident_Tier_Not_EnrolledInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Incident_Tier_Not_EnrolledInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_incident_tier_not_enrolled(inputs)
	if (locale === "cs") return __cs.system_incident_tier_not_enrolled(inputs)
	return __en.system_incident_tier_not_enrolled(inputs)
});
/**
* | output |
* | --- |
* | "No incidents in the last 7 days." |
*
* @param {System_Incidents_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_incidents_empty = /** @type {((inputs?: System_Incidents_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Incidents_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_incidents_empty(inputs)
	if (locale === "cs") return __cs.system_incidents_empty(inputs)
	return __en.system_incidents_empty(inputs)
});
/**
* | output |
* | --- |
* | "Network incidents" |
*
* @param {System_Incidents_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_incidents_title = /** @type {((inputs?: System_Incidents_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Incidents_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_incidents_title(inputs)
	if (locale === "cs") return __cs.system_incidents_title(inputs)
	return __en.system_incidents_title(inputs)
});
/**
* | output |
* | --- |
* | "All networks" |
*
* @param {System_Network_BackInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_network_back = /** @type {((inputs?: System_Network_BackInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Network_BackInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_network_back(inputs)
	if (locale === "cs") return __cs.system_network_back(inputs)
	return __en.system_network_back(inputs)
});
/**
* | output |
* | --- |
* | "Connect a channel" |
*
* @param {System_Network_ConnectInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_network_connect = /** @type {((inputs?: System_Network_ConnectInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Network_ConnectInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_network_connect(inputs)
	if (locale === "cs") return __cs.system_network_connect(inputs)
	return __en.system_network_connect(inputs)
});
/**
* | output |
* | --- |
* | "Server app" |
*
* @param {System_Network_StatusInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_network_status = /** @type {((inputs?: System_Network_StatusInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Network_StatusInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_network_status(inputs)
	if (locale === "cs") return __cs.system_network_status(inputs)
	return __en.system_network_status(inputs)
});
/**
* | output |
* | --- |
* | "Set up a network" |
*
* @param {System_Network_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_network_title = /** @type {((inputs?: System_Network_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Network_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_network_title(inputs)
	if (locale === "cs") return __cs.system_network_title(inputs)
	return __en.system_network_title(inputs)
});
/**
* | output |
* | --- |
* | "This network has no setup guide." |
*
* @param {System_Network_UnknownInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_network_unknown = /** @type {((inputs?: System_Network_UnknownInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Network_UnknownInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_network_unknown(inputs)
	if (locale === "cs") return __cs.system_network_unknown(inputs)
	return __en.system_network_unknown(inputs)
});
/**
* | output |
* | --- |
* | "Each network needs an app on this server before anyone can connect a channel. You set it up once per network." |
*
* @param {System_Networks_IntroInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_networks_intro = /** @type {((inputs?: System_Networks_IntroInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Networks_IntroInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_networks_intro(inputs)
	if (locale === "cs") return __cs.system_networks_intro(inputs)
	return __en.system_networks_intro(inputs)
});
/**
* | output |
* | --- |
* | "Setup guide" |
*
* @param {System_Networks_Open_GuideInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_networks_open_guide = /** @type {((inputs?: System_Networks_Open_GuideInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Networks_Open_GuideInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_networks_open_guide(inputs)
	if (locale === "cs") return __cs.system_networks_open_guide(inputs)
	return __en.system_networks_open_guide(inputs)
});
/**
* | output |
* | --- |
* | "Mastodon needs no setup. For Telegram, each workspace adds its own bot under Own apps." |
*
* @param {System_Networks_OthersInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_networks_others = /** @type {((inputs?: System_Networks_OthersInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Networks_OthersInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_networks_others(inputs)
	if (locale === "cs") return __cs.system_networks_others(inputs)
	return __en.system_networks_others(inputs)
});
/**
* | output |
* | --- |
* | "Networks" |
*
* @param {System_Networks_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_networks_title = /** @type {((inputs?: System_Networks_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Networks_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_networks_title(inputs)
	if (locale === "cs") return __cs.system_networks_title(inputs)
	return __en.system_networks_title(inputs)
});
/**
* | output |
* | --- |
* | "No data" |
*
* @param {System_No_DataInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_no_data = /** @type {((inputs?: System_No_DataInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_No_DataInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_no_data(inputs)
	if (locale === "cs") return __cs.system_no_data(inputs)
	return __en.system_no_data(inputs)
});
/**
* | output |
* | --- |
* | "OK" |
*
* @param {System_OkInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_ok = /** @type {((inputs?: System_OkInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_OkInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_ok(inputs)
	if (locale === "cs") return __cs.system_ok(inputs)
	return __en.system_ok(inputs)
});
/**
* | output |
* | --- |
* | "Set up" |
*
* @param {System_Provider_App_ActiveInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_provider_app_active = /** @type {((inputs?: System_Provider_App_ActiveInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Provider_App_ActiveInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_provider_app_active(inputs)
	if (locale === "cs") return __cs.system_provider_app_active(inputs)
	return __en.system_provider_app_active(inputs)
});
/**
* | output |
* | --- |
* | "Turned off" |
*
* @param {System_Provider_App_DisabledInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_provider_app_disabled = /** @type {((inputs?: System_Provider_App_DisabledInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Provider_App_DisabledInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_provider_app_disabled(inputs)
	if (locale === "cs") return __cs.system_provider_app_disabled(inputs)
	return __en.system_provider_app_disabled(inputs)
});
/**
* | output |
* | --- |
* | "Needs fixing" |
*
* @param {System_Provider_App_MisconfiguredInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_provider_app_misconfigured = /** @type {((inputs?: System_Provider_App_MisconfiguredInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Provider_App_MisconfiguredInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_provider_app_misconfigured(inputs)
	if (locale === "cs") return __cs.system_provider_app_misconfigured(inputs)
	return __en.system_provider_app_misconfigured(inputs)
});
/**
* | output |
* | --- |
* | "Not set up" |
*
* @param {System_Provider_App_NoneInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_provider_app_none = /** @type {((inputs?: System_Provider_App_NoneInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Provider_App_NoneInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_provider_app_none(inputs)
	if (locale === "cs") return __cs.system_provider_app_none(inputs)
	return __en.system_provider_app_none(inputs)
});
/**
* | output |
* | --- |
* | "Open Own apps" |
*
* @param {System_Provider_App_Own_AppsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_provider_app_own_apps = /** @type {((inputs?: System_Provider_App_Own_AppsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Provider_App_Own_AppsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_provider_app_own_apps(inputs)
	if (locale === "cs") return __cs.system_provider_app_own_apps(inputs)
	return __en.system_provider_app_own_apps(inputs)
});
/**
* | output |
* | --- |
* | "Setup not finished" |
*
* @param {System_Provider_App_UnfinishedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_provider_app_unfinished = /** @type {((inputs?: System_Provider_App_UnfinishedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Provider_App_UnfinishedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_provider_app_unfinished(inputs)
	if (locale === "cs") return __cs.system_provider_app_unfinished(inputs)
	return __en.system_provider_app_unfinished(inputs)
});
/**
* | output |
* | --- |
* | "Workspaces can register their own app." |
*
* @param {System_Provider_App_Workspace_AppsInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_provider_app_workspace_apps = /** @type {((inputs?: System_Provider_App_Workspace_AppsInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Provider_App_Workspace_AppsInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_provider_app_workspace_apps(inputs)
	if (locale === "cs") return __cs.system_provider_app_workspace_apps(inputs)
	return __en.system_provider_app_workspace_apps(inputs)
});
/**
* | output |
* | --- |
* | "No network on this server needs an app." |
*
* @param {System_Provider_Apps_EmptyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_provider_apps_empty = /** @type {((inputs?: System_Provider_Apps_EmptyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Provider_Apps_EmptyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_provider_apps_empty(inputs)
	if (locale === "cs") return __cs.system_provider_apps_empty(inputs)
	return __en.system_provider_apps_empty(inputs)
});
/**
* | output |
* | --- |
* | "Networks on this server" |
*
* @param {System_Provider_Apps_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_provider_apps_title = /** @type {((inputs?: System_Provider_Apps_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Provider_Apps_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_provider_apps_title(inputs)
	if (locale === "cs") return __cs.system_provider_apps_title(inputs)
	return __en.system_provider_apps_title(inputs)
});
/**
* | output |
* | --- |
* | "If the app was registered with the wrong ID or address, remove it with this command. Then set it up again with the steps above. This works only while no chan..." |
*
* @param {System_Remove_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_remove_hint = /** @type {((inputs?: System_Remove_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Remove_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_remove_hint(inputs)
	if (locale === "cs") return __cs.system_remove_hint(inputs)
	return __en.system_remove_hint(inputs)
});
/**
* | output |
* | --- |
* | "Remove the app" |
*
* @param {System_Remove_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_remove_title = /** @type {((inputs?: System_Remove_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Remove_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_remove_title(inputs)
	if (locale === "cs") return __cs.system_remove_title(inputs)
	return __en.system_remove_title(inputs)
});
/**
* | output |
* | --- |
* | "The network refused this server's app. Run the command below again. Then check that the addresses under /oauth on this server open from the internet without ..." |
*
* @param {System_Repair_AddressInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_repair_address = /** @type {((inputs?: System_Repair_AddressInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Repair_AddressInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_repair_address(inputs)
	if (locale === "cs") return __cs.system_repair_address(inputs)
	return __en.system_repair_address(inputs)
});
/**
* | output |
* | --- |
* | "Nobody can connect yet, because the app has no active signing key. Run the command below again. It sets up the key." |
*
* @param {System_Repair_KeyInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_repair_key = /** @type {((inputs?: System_Repair_KeyInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Repair_KeyInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_repair_key(inputs)
	if (locale === "cs") return __cs.system_repair_key(inputs)
	return __en.system_repair_key(inputs)
});
/**
* | output |
* | --- |
* | "The network refused this server's app. Check on the network's developer site that the app is still allowed to run, then run this command with its current sec..." |
*
* @param {System_Repair_SecretInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_repair_secret = /** @type {((inputs?: System_Repair_SecretInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Repair_SecretInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_repair_secret(inputs)
	if (locale === "cs") return __cs.system_repair_secret(inputs)
	return __en.system_repair_secret(inputs)
});
/**
* | output |
* | --- |
* | "Fix this app" |
*
* @param {System_Repair_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_repair_title = /** @type {((inputs?: System_Repair_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Repair_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_repair_title(inputs)
	if (locale === "cs") return __cs.system_repair_title(inputs)
	return __en.system_repair_title(inputs)
});
/**
* | output |
* | --- |
* | "If connecting fails because the secret is wrong or has expired, run this command with the right one." |
*
* @param {System_Secret_HintInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_secret_hint = /** @type {((inputs?: System_Secret_HintInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Secret_HintInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_secret_hint(inputs)
	if (locale === "cs") return __cs.system_secret_hint(inputs)
	return __en.system_secret_hint(inputs)
});
/**
* | output |
* | --- |
* | "Replace the secret" |
*
* @param {System_Secret_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_secret_title = /** @type {((inputs?: System_Secret_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Secret_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_secret_title(inputs)
	if (locale === "cs") return __cs.system_secret_title(inputs)
	return __en.system_secret_title(inputs)
});
/**
* | output |
* | --- |
* | "Last 24 hours" |
*
* @param {System_Slo_DayInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_slo_day = /** @type {((inputs?: System_Slo_DayInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Slo_DayInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_slo_day(inputs)
	if (locale === "cs") return __cs.system_slo_day(inputs)
	return __en.system_slo_day(inputs)
});
/**
* | output |
* | --- |
* | "Published twice" |
*
* @param {System_Slo_DuplicatesInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_slo_duplicates = /** @type {((inputs?: System_Slo_DuplicatesInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Slo_DuplicatesInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_slo_duplicates(inputs)
	if (locale === "cs") return __cs.system_slo_duplicates(inputs)
	return __en.system_slo_duplicates(inputs)
});
/**
* | output |
* | --- |
* | "Published on time" |
*
* @param {System_Slo_On_TimeInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_slo_on_time = /** @type {((inputs?: System_Slo_On_TimeInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Slo_On_TimeInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_slo_on_time(inputs)
	if (locale === "cs") return __cs.system_slo_on_time(inputs)
	return __en.system_slo_on_time(inputs)
});
/**
* | output |
* | --- |
* | "Publishing goals" |
*
* @param {System_Slo_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_slo_title = /** @type {((inputs?: System_Slo_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Slo_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_slo_title(inputs)
	if (locale === "cs") return __cs.system_slo_title(inputs)
	return __en.system_slo_title(inputs)
});
/**
* | countPlural | output |
* | --- | --- |
* | "one" | "{count} automatic post" |
* | * | "{count} automatic posts" |
*
* @param {System_Slo_TotalInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_slo_total = /** @type {((inputs: System_Slo_TotalInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Slo_TotalInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_slo_total(inputs)
	if (locale === "cs") return __cs.system_slo_total(inputs)
	return __en.system_slo_total(inputs)
});
/**
* | output |
* | --- |
* | "Unconfirmed" |
*
* @param {System_Slo_UnconfirmedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_slo_unconfirmed = /** @type {((inputs?: System_Slo_UnconfirmedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Slo_UnconfirmedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_slo_unconfirmed(inputs)
	if (locale === "cs") return __cs.system_slo_unconfirmed(inputs)
	return __en.system_slo_unconfirmed(inputs)
});
/**
* | output |
* | --- |
* | "Last 7 days" |
*
* @param {System_Slo_WeekInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_slo_week = /** @type {((inputs?: System_Slo_WeekInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Slo_WeekInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_slo_week(inputs)
	if (locale === "cs") return __cs.system_slo_week(inputs)
	return __en.system_slo_week(inputs)
});
/**
* | output |
* | --- |
* | "On target" |
*
* @param {System_Target_MetInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_target_met = /** @type {((inputs?: System_Target_MetInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Target_MetInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_target_met(inputs)
	if (locale === "cs") return __cs.system_target_met(inputs)
	return __en.system_target_met(inputs)
});
/**
* | output |
* | --- |
* | "Missed" |
*
* @param {System_Target_MissedInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_target_missed = /** @type {((inputs?: System_Target_MissedInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_Target_MissedInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_target_missed(inputs)
	if (locale === "cs") return __cs.system_target_missed(inputs)
	return __en.system_target_missed(inputs)
});
/**
* | output |
* | --- |
* | "System" |
*
* @param {System_TitleInputs} inputs
* @param {{ locale?: "en" | "sk" | "cs" }} options
* @returns {LocalizedString}
*/
export const system_title = /** @type {((inputs?: System_TitleInputs, options?: { locale?: "en" | "sk" | "cs" }) => LocalizedString) & import('../runtime.js').MessageMetadata<System_TitleInputs, { locale?: "en" | "sk" | "cs" }, {}>} */ ((inputs = {}, options = {}) => {
	const locale = experimentalStaticLocale ?? options.locale ?? getLocale()
	if (locale === "sk") return __sk.system_title(inputs)
	if (locale === "cs") return __cs.system_title(inputs)
	return __en.system_title(inputs)
});
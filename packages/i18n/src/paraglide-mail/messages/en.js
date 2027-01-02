/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} App_Added_Notice_BodyInputs */
/** @typedef {{}} App_Added_Notice_ExpectedInputs */
/** @typedef {{}} App_Added_Notice_SubjectInputs */
/** @typedef {{}} App_Added_Notice_UnexpectedInputs */
/** @typedef {{}} App_Removed_Notice_BodyInputs */
/** @typedef {{}} App_Removed_Notice_ExpectedInputs */
/** @typedef {{}} App_Removed_Notice_SubjectInputs */
/** @typedef {{}} App_Removed_Notice_UnexpectedInputs */
/** @typedef {{}} Codes_Off_Notice_BodyInputs */
/** @typedef {{}} Codes_Off_Notice_ExpectedInputs */
/** @typedef {{}} Codes_Off_Notice_SubjectInputs */
/** @typedef {{}} Codes_Off_Notice_UnexpectedInputs */
/** @typedef {{}} Codes_Renewed_Notice_BodyInputs */
/** @typedef {{}} Codes_Renewed_Notice_ExpectedInputs */
/** @typedef {{}} Codes_Renewed_Notice_SubjectInputs */
/** @typedef {{}} Codes_Renewed_Notice_UnexpectedInputs */
/** @typedef {{ workspace: NonNullable<unknown>, date: NonNullable<unknown> }} Deletion_Requested_BodyInputs */
/** @typedef {{}} Deletion_Requested_ClosedInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Deletion_Requested_SubjectInputs */
/** @typedef {{ url: NonNullable<unknown> }} Deletion_Requested_UndoInputs */
/** @typedef {{}} Deletion_Requested_UnexpectedInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Email_FooterInputs */
/** @typedef {{ url: NonNullable<unknown> }} Email_ManageInputs */
/** @typedef {{ url: NonNullable<unknown> }} Email_OpenInputs */
/** @typedef {{ excerpt: NonNullable<unknown> }} Email_PostInputs */
/** @typedef {{ url: NonNullable<unknown> }} Email_VideoInputs */
/** @typedef {{ url: NonNullable<unknown> }} Email_Video_OnlyInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Export_Gone_BodyInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Export_Gone_SubjectInputs */
/** @typedef {{ url: NonNullable<unknown> }} Export_Gone_UnexpectedInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Export_Ready_BodyInputs */
/** @typedef {{}} Export_Ready_ExpiryInputs */
/** @typedef {{ url: NonNullable<unknown> }} Export_Ready_OpenInputs */
/** @typedef {{ workspace: NonNullable<unknown> }} Export_Ready_SubjectInputs */
/** @typedef {{}} Export_Ready_UnexpectedInputs */
/** @typedef {{}} Factor_Added_Notice_BodyInputs */
/** @typedef {{}} Factor_Added_Notice_ExpectedInputs */
/** @typedef {{}} Factor_Added_Notice_SubjectInputs */
/** @typedef {{}} Factor_Added_Notice_UnexpectedInputs */
/** @typedef {{}} Factor_Cleared_Notice_BodyInputs */
/** @typedef {{}} Factor_Cleared_Notice_ExpectedInputs */
/** @typedef {{}} Factor_Cleared_Notice_SubjectInputs */
/** @typedef {{}} Factor_Cleared_Notice_UnexpectedInputs */
/** @typedef {{}} Factor_Removed_Notice_BodyInputs */
/** @typedef {{}} Factor_Removed_Notice_ExpectedInputs */
/** @typedef {{}} Factor_Removed_Notice_SubjectInputs */
/** @typedef {{}} Factor_Removed_Notice_UnexpectedInputs */
/** @typedef {{}} Factor_Replaced_Notice_BodyInputs */
/** @typedef {{}} Factor_Replaced_Notice_ExpectedInputs */
/** @typedef {{}} Factor_Replaced_Notice_SubjectInputs */
/** @typedef {{}} Factor_Replaced_Notice_UnexpectedInputs */
/** @typedef {{}} First_Passkey_Notice_BodyInputs */
/** @typedef {{}} First_Passkey_Notice_ExpectedInputs */
/** @typedef {{}} First_Passkey_Notice_UnexpectedInputs */
/** @typedef {{}} First_Password_AgainInputs */
/** @typedef {{}} First_Password_BodyInputs */
/** @typedef {{}} First_Password_ExpiryInputs */
/** @typedef {{ url: NonNullable<unknown> }} First_Password_OpenInputs */
/** @typedef {{}} First_Password_PrivateInputs */
/** @typedef {{}} First_Password_SubjectInputs */
/** @typedef {{}} Last_Passkey_Removed_Notice_BodyInputs */
/** @typedef {{}} Last_Passkey_Removed_Notice_ExpectedInputs */
/** @typedef {{}} Last_Passkey_Removed_Notice_SubjectInputs */
/** @typedef {{}} Last_Passkey_Removed_Notice_UnexpectedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Meta_Status_CompletedInputs */
/** @typedef {{}} Meta_Status_KeptInputs */
/** @typedef {{}} Meta_Status_NoneInputs */
/** @typedef {{}} Meta_Status_ReceivedInputs */
/** @typedef {{}} Meta_Status_UnknownInputs */
/** @typedef {{}} Passkey_Added_Notice_BodyInputs */
/** @typedef {{}} Passkey_Added_Notice_ExpectedInputs */
/** @typedef {{}} Passkey_Added_Notice_SubjectInputs */
/** @typedef {{}} Passkey_Added_Notice_UnexpectedInputs */
/** @typedef {{}} Passkey_Removed_Notice_BodyInputs */
/** @typedef {{}} Passkey_Removed_Notice_ExpectedInputs */
/** @typedef {{}} Passkey_Removed_Notice_SubjectInputs */
/** @typedef {{}} Passkey_Removed_Notice_UnexpectedInputs */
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
/** @typedef {{}} Setup_Link_BodyInputs */
/** @typedef {{}} Setup_Link_ExpiryInputs */
/** @typedef {{ url: NonNullable<unknown> }} Setup_Link_OpenInputs */
/** @typedef {{}} Setup_Link_SubjectInputs */
/** @typedef {{}} Setup_Link_UnexpectedInputs */
/** @typedef {{}} Wrong_Codes_Notice_BodyInputs */
/** @typedef {{}} Wrong_Codes_Notice_ExpectedInputs */
/** @typedef {{}} Wrong_Codes_Notice_SubjectInputs */
/** @typedef {{}} Wrong_Codes_Notice_UnexpectedInputs */
import * as __paraglideRegistry from "../registry.js"


export const app_added_notice_body = /** @type {(inputs: App_Added_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You can now also sign in to your Kronaut account with your password and a code from an authenticator app. Your recovery codes stay the same.`)
};

export const app_added_notice_expected = /** @type {(inputs: App_Added_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If you did this, you don't need to do anything.`)
};

export const app_added_notice_subject = /** @type {(inputs: App_Added_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`An authenticator app was added to your Kronaut account`)
};

export const app_added_notice_unexpected = /** @type {(inputs: App_Added_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If it wasn't you, someone else can get into your account. Tell the person who runs this Kronaut right away.`)
};

export const app_removed_notice_body = /** @type {(inputs: App_Removed_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Codes from the authenticator app no longer sign in to your Kronaut account. Your old recovery codes no longer work: Kronaut showed new ones after the change. Your other sessions were signed out.`)
};

export const app_removed_notice_expected = /** @type {(inputs: App_Removed_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If you did this, keep the new recovery codes in a safe place.`)
};

export const app_removed_notice_subject = /** @type {(inputs: App_Removed_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The authenticator app was removed from your Kronaut account`)
};

export const app_removed_notice_unexpected = /** @type {(inputs: App_Removed_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If it wasn't you, change your password right away and tell the person who runs this Kronaut.`)
};

export const codes_off_notice_body = /** @type {(inputs: Codes_Off_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`After 100 wrong codes in a row, Kronaut switched off that kind of sign-in code for your account.`)
};

export const codes_off_notice_expected = /** @type {(inputs: Codes_Off_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`To switch it back on, sign in another way: with a passkey, or with the other kind of code (from your authenticator app or a recovery code). If nothing works, ask the person who runs this Kronaut.`)
};

export const codes_off_notice_subject = /** @type {(inputs: Codes_Off_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sign-in codes were switched off on your Kronaut account`)
};

export const codes_off_notice_unexpected = /** @type {(inputs: Codes_Off_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If it wasn't you, someone knows your password. Sign in another way first, then change your password in your account settings. If you can't sign in, ask the person who runs this Kronaut for help right away.`)
};

export const codes_renewed_notice_body = /** @type {(inputs: Codes_Renewed_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`New recovery codes were made for your Kronaut account. The old ones no longer work.`)
};

export const codes_renewed_notice_expected = /** @type {(inputs: Codes_Renewed_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If you did this, keep the new codes in a safe place.`)
};

export const codes_renewed_notice_subject = /** @type {(inputs: Codes_Renewed_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`New recovery codes for your Kronaut account`)
};

export const codes_renewed_notice_unexpected = /** @type {(inputs: Codes_Renewed_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If it wasn't you, someone else can get into your account. Change your password right away and tell the person who runs this Kronaut.`)
};

export const deletion_requested_body = /** @type {(inputs: Deletion_Requested_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`An owner asked to delete the ${i?.workspace} workspace. Kronaut removes it for good after ${i?.date}, with its posts, media, channels and members.`)
};

export const deletion_requested_closed = /** @type {(inputs: Deletion_Requested_ClosedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Until then the workspace is closed: nobody can open it, and nothing more is published from it. Posts that are already on the networks stay there.`)
};

export const deletion_requested_subject = /** @type {(inputs: Deletion_Requested_SubjectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.workspace} will be deleted`)
};

export const deletion_requested_undo = /** @type {(inputs: Deletion_Requested_UndoInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Any owner can undo the deletion until that time. Sign in and choose "Undo deletion": ${i?.url}`)
};

export const deletion_requested_unexpected = /** @type {(inputs: Deletion_Requested_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Every owner gets this email, and it is the last one about this workspace.`)
};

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

export const email_video = /** @type {(inputs: Email_VideoInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Look at the video. If its cover is missing, you can set it there by hand: ${i?.url}`)
};

export const email_video_only = /** @type {(inputs: Email_Video_OnlyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Open the video: ${i?.url}`)
};

export const export_gone_body = /** @type {(inputs: Export_Gone_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`An owner made a copy of the data and media of the ${i?.workspace} workspace. The file has since been deleted, but it may have been downloaded before that.`)
};

export const export_gone_subject = /** @type {(inputs: Export_Gone_SubjectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`An export of ${i?.workspace} was made`)
};

export const export_gone_unexpected = /** @type {(inputs: Export_Gone_UnexpectedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Every owner gets this email. If you don't know who asked for the export, see it here: ${i?.url}`)
};

export const export_ready_body = /** @type {(inputs: Export_Ready_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`A copy of the data and media of the ${i?.workspace} workspace is ready to download.`)
};

export const export_ready_expiry = /** @type {(inputs: Export_Ready_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut deletes the file 3 days after it was made, or earlier: when a newer export is ready, or when data in it has to be deleted. Only owners of the workspace can download it.`)
};

export const export_ready_open = /** @type {(inputs: Export_Ready_OpenInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Download it in Kronaut: ${i?.url}`)
};

export const export_ready_subject = /** @type {(inputs: Export_Ready_SubjectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The export of ${i?.workspace} is ready`)
};

export const export_ready_unexpected = /** @type {(inputs: Export_Ready_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Every owner gets this email. If you don't know who asked for the export, open that page: it names them, and you can delete the file there.`)
};

export const factor_added_notice_body = /** @type {(inputs: Factor_Added_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Signing in to your Kronaut account now needs a code from an authenticator app. Your other sessions were signed out.`)
};

export const factor_added_notice_expected = /** @type {(inputs: Factor_Added_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If you did this, keep your recovery codes in a safe place. You need one if you lose your phone.`)
};

export const factor_added_notice_subject = /** @type {(inputs: Factor_Added_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`An authenticator app was added to your Kronaut account`)
};

export const factor_added_notice_unexpected = /** @type {(inputs: Factor_Added_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If it wasn't you, someone else controls your sign-in. Tell the person who runs this Kronaut right away.`)
};

export const factor_cleared_notice_body = /** @type {(inputs: Factor_Cleared_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The person who runs this Kronaut removed every second step of your account (passkeys, authenticator app and recovery codes) and signed you out on every device. Your password alone now opens your account.`)
};

export const factor_cleared_notice_expected = /** @type {(inputs: Factor_Cleared_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If you asked for this, sign in with your password.`)
};

export const factor_cleared_notice_subject = /** @type {(inputs: Factor_Cleared_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The second step of your Kronaut sign-in was removed`)
};

export const factor_cleared_notice_unexpected = /** @type {(inputs: Factor_Cleared_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If you didn't ask for this, tell the person who runs this Kronaut right away.`)
};

export const factor_removed_notice_body = /** @type {(inputs: Factor_Removed_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The authenticator app and the recovery codes of your Kronaut account were removed. Your password alone now opens your account. Your other sessions were signed out.`)
};

export const factor_removed_notice_expected = /** @type {(inputs: Factor_Removed_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If you did this, you don't need to do anything.`)
};

export const factor_removed_notice_subject = /** @type {(inputs: Factor_Removed_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The authenticator app was removed from your Kronaut account`)
};

export const factor_removed_notice_unexpected = /** @type {(inputs: Factor_Removed_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If it wasn't you, change your password right away and tell the person who runs this Kronaut.`)
};

export const factor_replaced_notice_body = /** @type {(inputs: Factor_Replaced_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The authenticator app of your Kronaut account was replaced. The old app and the old recovery codes no longer work, and your other sessions were signed out.`)
};

export const factor_replaced_notice_expected = /** @type {(inputs: Factor_Replaced_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If you did this, keep your new recovery codes in a safe place.`)
};

export const factor_replaced_notice_subject = /** @type {(inputs: Factor_Replaced_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The authenticator app on your Kronaut account was replaced`)
};

export const factor_replaced_notice_unexpected = /** @type {(inputs: Factor_Replaced_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If it wasn't you, someone else controls your sign-in. Tell the person who runs this Kronaut right away.`)
};

export const first_passkey_notice_body = /** @type {(inputs: First_Passkey_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your Kronaut account now has a passkey. It signs you in without your password, and your password alone no longer opens the account. Your other sessions were signed out.`)
};

export const first_passkey_notice_expected = /** @type {(inputs: First_Passkey_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If you did this, keep your recovery codes in a safe place. You need one if you lose the device with your passkey.`)
};

export const first_passkey_notice_unexpected = /** @type {(inputs: First_Passkey_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If it wasn't you, someone else controls your sign-in. Tell the person who runs this Kronaut right away.`)
};

export const first_password_again = /** @type {(inputs: First_Password_AgainInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If a page asks you to sign in or enter a code before you see Kronaut, do that first, then open the link from this email again.`)
};

export const first_password_body = /** @type {(inputs: First_Password_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`An account was made for you in Kronaut, where you plan and publish social media posts.`)
};

export const first_password_expiry = /** @type {(inputs: First_Password_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The link works once, for 3 days. If it no longer works, ask the person who runs this Kronaut for a new one.`)
};

export const first_password_open = /** @type {(inputs: First_Password_OpenInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Open this link and choose your password: ${i?.url}`)
};

export const first_password_private = /** @type {(inputs: First_Password_PrivateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Don't forward this email: anyone with the link can choose the password. If you didn't expect it, ignore it.`)
};

export const first_password_subject = /** @type {(inputs: First_Password_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Set your password for Kronaut`)
};

export const last_passkey_removed_notice_body = /** @type {(inputs: Last_Passkey_Removed_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The last passkey and the recovery codes of your Kronaut account were removed. Your password alone now opens your account. Your other sessions were signed out.`)
};

export const last_passkey_removed_notice_expected = /** @type {(inputs: Last_Passkey_Removed_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If you did this, delete the passkey in your password manager or on your security key too.`)
};

export const last_passkey_removed_notice_subject = /** @type {(inputs: Last_Passkey_Removed_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The last passkey was removed from your Kronaut account`)
};

export const last_passkey_removed_notice_unexpected = /** @type {(inputs: Last_Passkey_Removed_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If it wasn't you, change your password right away and tell the person who runs this Kronaut.`)
};

export const meta_status_completed = /** @type {(inputs: Meta_Status_CompletedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Done. Kronaut deleted the data of ${i?.count} channel.`);
	return /** @type {LocalizedString} */ (`Done. Kronaut deleted the data of ${i?.count} channels.`)
};

export const meta_status_kept = /** @type {(inputs: Meta_Status_KeptInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The posts made in Kronaut stay, because they belong to the workspace where they were written. Meta's IDs of the account and of its posts stay too: Kronaut needs them to recognize the channel when it is connected again and to prove that a post went out. To have these removed as well, ask the owner of the workspace or the person who runs this Kronaut.`)
};

export const meta_status_none = /** @type {(inputs: Meta_Status_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut found no channel linked to this Meta account. A channel connected before this feature existed can't be matched: its workspace owner can disconnect it, or reconnect it once.`)
};

export const meta_status_received = /** @type {(inputs: Meta_Status_ReceivedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut received your request and is deleting your data.`)
};

export const meta_status_unknown = /** @type {(inputs: Meta_Status_UnknownInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Unknown confirmation code.`)
};

export const passkey_added_notice_body = /** @type {(inputs: Passkey_Added_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A new passkey can now sign in to your Kronaut account, without your password.`)
};

export const passkey_added_notice_expected = /** @type {(inputs: Passkey_Added_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If you did this, you don't need to do anything.`)
};

export const passkey_added_notice_subject = /** @type {(inputs: Passkey_Added_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A passkey was added to your Kronaut account`)
};

export const passkey_added_notice_unexpected = /** @type {(inputs: Passkey_Added_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If it wasn't you, someone else can get into your account. Tell the person who runs this Kronaut right away.`)
};

export const passkey_removed_notice_body = /** @type {(inputs: Passkey_Removed_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`One of the passkeys of your Kronaut account no longer signs in to it. Your old recovery codes no longer work either: Kronaut showed new ones after the change. Your other sessions were signed out.`)
};

export const passkey_removed_notice_expected = /** @type {(inputs: Passkey_Removed_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If you did this, delete it in your password manager or on your security key too.`)
};

export const passkey_removed_notice_subject = /** @type {(inputs: Passkey_Removed_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A passkey was removed from your Kronaut account`)
};

export const passkey_removed_notice_unexpected = /** @type {(inputs: Passkey_Removed_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If it wasn't you, change your password right away and tell the person who runs this Kronaut.`)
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

export const setup_link_body = /** @type {(inputs: Setup_Link_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You asked to add a second step to your Kronaut account: a passkey or an authenticator app.`)
};

export const setup_link_expiry = /** @type {(inputs: Setup_Link_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The link works once, for 15 minutes.`)
};

export const setup_link_open = /** @type {(inputs: Setup_Link_OpenInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Open this link and enter your password to go on: ${i?.url}`)
};

export const setup_link_subject = /** @type {(inputs: Setup_Link_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Set up the second step of your Kronaut sign-in`)
};

export const setup_link_unexpected = /** @type {(inputs: Setup_Link_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If you didn't ask for this, someone is signed in to your account. Don't open the link. Change your password in your account settings.`)
};

export const wrong_codes_notice_body = /** @type {(inputs: Wrong_Codes_Notice_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Someone entered your Kronaut password correctly and then a wrong sign-in code five times in a row.`)
};

export const wrong_codes_notice_expected = /** @type {(inputs: Wrong_Codes_Notice_ExpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If that was you, you don't need to do anything. Check that the clock on your phone is right.`)
};

export const wrong_codes_notice_subject = /** @type {(inputs: Wrong_Codes_Notice_SubjectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Wrong sign-in codes on your Kronaut account`)
};

export const wrong_codes_notice_unexpected = /** @type {(inputs: Wrong_Codes_Notice_UnexpectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`If it wasn't you, someone knows your password. Change it in your account settings right away, or ask the person who runs this Kronaut for a password reset link.`)
};
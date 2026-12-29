/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{ count: NonNullable<unknown> }} Workspace_Closed_CanceledInputs */
/** @typedef {{ count: NonNullable<unknown> }} Workspace_Closed_EvergreenInputs */
/** @typedef {{}} Workspace_Closed_KeepInputs */
/** @typedef {{}} Workspace_Closed_Not_FoundInputs */
/** @typedef {{}} Workspace_Closed_PasswordInputs */
/** @typedef {{}} Workspace_Closed_TitleInputs */
/** @typedef {{}} Workspace_Closed_Too_LateInputs */
/** @typedef {{}} Workspace_Closed_UndoInputs */
/** @typedef {{}} Workspace_Closed_Undo_BodyInputs */
/** @typedef {{}} Workspace_Closed_Undo_ConfirmInputs */
/** @typedef {{ name: NonNullable<unknown> }} Workspace_Closed_Undo_TitleInputs */
/** @typedef {{ name: NonNullable<unknown> }} Workspace_Closed_UndoneInputs */
/** @typedef {{ when: NonNullable<unknown> }} Workspace_Closed_UntilInputs */
/** @typedef {{ when: NonNullable<unknown> }} Workspace_Data_AskedInputs */
/** @typedef {{ who: NonNullable<unknown>, when: NonNullable<unknown> }} Workspace_Data_Asked_ByInputs */
/** @typedef {{}} Workspace_Data_Being_MadeInputs */
/** @typedef {{}} Workspace_Data_ConflictInputs */
/** @typedef {{}} Workspace_Data_ContentsInputs */
/** @typedef {{}} Workspace_Data_DeleteInputs */
/** @typedef {{}} Workspace_Data_Delete_BodyInputs */
/** @typedef {{}} Workspace_Data_Delete_TitleInputs */
/** @typedef {{}} Workspace_Data_DeletedInputs */
/** @typedef {{}} Workspace_Data_DownloadInputs */
/** @typedef {{}} Workspace_Data_ExpiredInputs */
/** @typedef {{}} Workspace_Data_ExportInputs */
/** @typedef {{}} Workspace_Data_FailedInputs */
/** @typedef {{}} Workspace_Data_Failed_InternalInputs */
/** @typedef {{}} Workspace_Data_Failed_No_SpaceInputs */
/** @typedef {{}} Workspace_Data_Failed_Timed_OutInputs */
/** @typedef {{}} Workspace_Data_GoneInputs */
/** @typedef {{}} Workspace_Data_IntroInputs */
/** @typedef {{}} Workspace_Data_KeepInputs */
/** @typedef {{}} Workspace_Data_ListInputs */
/** @typedef {{}} Workspace_Data_MakeInputs */
/** @typedef {{}} Workspace_Data_Owners_OnlyInputs */
/** @typedef {{}} Workspace_Data_PasswordInputs */
/** @typedef {{}} Workspace_Data_PersonalInputs */
/** @typedef {{}} Workspace_Data_ReadyInputs */
/** @typedef {{}} Workspace_Data_RetryInputs */
/** @typedef {{}} Workspace_Data_RulesInputs */
/** @typedef {{}} Workspace_Data_StartedInputs */
/** @typedef {{}} Workspace_Data_TitleInputs */
/** @typedef {{}} Workspace_Data_Too_ManyInputs */
/** @typedef {{ size: NonNullable<unknown>, when: NonNullable<unknown> }} Workspace_Data_UntilInputs */
/** @typedef {{}} Workspace_Deletion_DaysInputs */
/** @typedef {{ name: NonNullable<unknown> }} Workspace_Deletion_DialogInputs */
/** @typedef {{ name: NonNullable<unknown>, when: NonNullable<unknown> }} Workspace_Deletion_DoneInputs */
/** @typedef {{}} Workspace_Deletion_ExportInputs */
/** @typedef {{}} Workspace_Deletion_ExportingInputs */
/** @typedef {{}} Workspace_Deletion_GoneInputs */
/** @typedef {{}} Workspace_Deletion_IntroInputs */
/** @typedef {{ name: NonNullable<unknown> }} Workspace_Deletion_NameInputs */
/** @typedef {{}} Workspace_Deletion_NowInputs */
/** @typedef {{}} Workspace_Deletion_OpenInputs */
/** @typedef {{}} Workspace_Deletion_PasswordInputs */
/** @typedef {{}} Workspace_Deletion_PostsInputs */
/** @typedef {{}} Workspace_Deletion_TitleInputs */
/** @typedef {{}} Workspace_Deletion_Wrong_NameInputs */
import * as __paraglideRegistry from "../registry.js"


export const workspace_closed_canceled = /** @type {(inputs: Workspace_Closed_CanceledInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} post was canceled. You can move it back to draft and schedule it again.`);
	return /** @type {LocalizedString} */ (`${i?.count} posts were canceled. You can move them back to draft and schedule them again.`)
};

export const workspace_closed_evergreen = /** @type {(inputs: Workspace_Closed_EvergreenInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} of them is an evergreen post. It isn't repeated on that channel until it is back in draft.`);
	return /** @type {LocalizedString} */ (`${i?.count} of them are evergreen posts. They aren't repeated on those channels until they are back in draft.`)
};

export const workspace_closed_keep = /** @type {(inputs: Workspace_Closed_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Leave it closed`)
};

export const workspace_closed_not_found = /** @type {(inputs: Workspace_Closed_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This workspace can't be opened again from here.`)
};

export const workspace_closed_password = /** @type {(inputs: Workspace_Closed_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Opening a workspace again needs your password.`)
};

export const workspace_closed_title = /** @type {(inputs: Workspace_Closed_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Closed workspaces`)
};

export const workspace_closed_too_late = /** @type {(inputs: Workspace_Closed_Too_LateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The 7 days are over, so this workspace can't be opened again.`)
};

export const workspace_closed_undo = /** @type {(inputs: Workspace_Closed_UndoInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Undo deletion`)
};

export const workspace_closed_undo_body = /** @type {(inputs: Workspace_Closed_Undo_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Members, API keys and review links work again. Posts that were scheduled stay canceled, and RSS feeds stay paused until you resume them.`)
};

export const workspace_closed_undo_confirm = /** @type {(inputs: Workspace_Closed_Undo_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Open again`)
};

export const workspace_closed_undo_title = /** @type {(inputs: Workspace_Closed_Undo_TitleInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Open ${i?.name} again?`)
};

export const workspace_closed_undone = /** @type {(inputs: Workspace_Closed_UndoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.name} is open again.`)
};

export const workspace_closed_until = /** @type {(inputs: Workspace_Closed_UntilInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Will be deleted after ${i?.when}`)
};

export const workspace_data_asked = /** @type {(inputs: Workspace_Data_AskedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Asked for on ${i?.when} by someone who is no longer a member`)
};

export const workspace_data_asked_by = /** @type {(inputs: Workspace_Data_Asked_ByInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Asked for by ${i?.who} on ${i?.when}`)
};

export const workspace_data_being_made = /** @type {(inputs: Workspace_Data_Being_MadeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Being made`)
};

export const workspace_data_conflict = /** @type {(inputs: Workspace_Data_ConflictInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`An export is already being made.`)
};

export const workspace_data_contents = /** @type {(inputs: Workspace_Data_ContentsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`An export is one zip file with the posts, channels, approvals, comments, statistics and audit log of this workspace, and its media files. It holds no passwords, keys or channel sign-ins.`)
};

export const workspace_data_delete = /** @type {(inputs: Workspace_Data_DeleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Delete now`)
};

export const workspace_data_delete_body = /** @type {(inputs: Workspace_Data_Delete_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The file is gone at once. You can make a new export at any time.`)
};

export const workspace_data_delete_title = /** @type {(inputs: Workspace_Data_Delete_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Delete this export?`)
};

export const workspace_data_deleted = /** @type {(inputs: Workspace_Data_DeletedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The export is deleted`)
};

export const workspace_data_download = /** @type {(inputs: Workspace_Data_DownloadInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Download`)
};

export const workspace_data_expired = /** @type {(inputs: Workspace_Data_ExpiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Expired`)
};

export const workspace_data_export = /** @type {(inputs: Workspace_Data_ExportInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Export`)
};

export const workspace_data_failed = /** @type {(inputs: Workspace_Data_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Failed`)
};

export const workspace_data_failed_internal = /** @type {(inputs: Workspace_Data_Failed_InternalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Something went wrong while it was being made.`)
};

export const workspace_data_failed_no_space = /** @type {(inputs: Workspace_Data_Failed_No_SpaceInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The server has too little space for it. Whoever runs the server has to free some first.`)
};

export const workspace_data_failed_timed_out = /** @type {(inputs: Workspace_Data_Failed_Timed_OutInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`It took too long.`)
};

export const workspace_data_gone = /** @type {(inputs: Workspace_Data_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This export is not available any more.`)
};

export const workspace_data_intro = /** @type {(inputs: Workspace_Data_IntroInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Take a copy of everything in this workspace, or delete it.`)
};

export const workspace_data_keep = /** @type {(inputs: Workspace_Data_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Keep`)
};

export const workspace_data_list = /** @type {(inputs: Workspace_Data_ListInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Exports of the last 30 days`)
};

export const workspace_data_make = /** @type {(inputs: Workspace_Data_MakeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Make an export`)
};

export const workspace_data_owners_only = /** @type {(inputs: Workspace_Data_Owners_OnlyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Only owners can make and download exports.`)
};

export const workspace_data_password = /** @type {(inputs: Workspace_Data_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`An export holds everything in the workspace, so it needs your password.`)
};

export const workspace_data_personal = /** @type {(inputs: Workspace_Data_PersonalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`It does hold personal data, such as the names and email addresses of members and reviewers. Keep it somewhere safe.`)
};

export const workspace_data_ready = /** @type {(inputs: Workspace_Data_ReadyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ready`)
};

export const workspace_data_retry = /** @type {(inputs: Workspace_Data_RetryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Try again`)
};

export const workspace_data_rules = /** @type {(inputs: Workspace_Data_RulesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`When it is ready, every owner gets an email, if this server can send email. The file is deleted after 3 days, or when a newer export is ready.`)
};

export const workspace_data_started = /** @type {(inputs: Workspace_Data_StartedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The export is being made`)
};

export const workspace_data_title = /** @type {(inputs: Workspace_Data_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Workspace data`)
};

export const workspace_data_too_many = /** @type {(inputs: Workspace_Data_Too_ManyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This workspace has made too many exports today. Try again tomorrow.`)
};

export const workspace_data_until = /** @type {(inputs: Workspace_Data_UntilInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.size}, available until ${i?.when}`)
};

export const workspace_deletion_days = /** @type {(inputs: Workspace_Deletion_DaysInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`For 7 days any owner can undo this in their account settings. Every owner gets an email, if this server can send email.`)
};

export const workspace_deletion_dialog = /** @type {(inputs: Workspace_Deletion_DialogInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Delete ${i?.name}?`)
};

export const workspace_deletion_done = /** @type {(inputs: Workspace_Deletion_DoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.name} is closed. It will be deleted after ${i?.when}.`)
};

export const workspace_deletion_export = /** @type {(inputs: Workspace_Deletion_ExportInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Want to keep a copy? Make an export first.`)
};

export const workspace_deletion_exporting = /** @type {(inputs: Workspace_Deletion_ExportingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`An export is still being made. Wait until it is ready, then delete the workspace.`)
};

export const workspace_deletion_gone = /** @type {(inputs: Workspace_Deletion_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`After that, posts, media, statistics, channels and the audit log are deleted for good. Backups of the server keep them until they rotate out.`)
};

export const workspace_deletion_intro = /** @type {(inputs: Workspace_Deletion_IntroInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nobody can open the workspace any more, and nothing more is published from it. You have 7 days to undo this.`)
};

export const workspace_deletion_name = /** @type {(inputs: Workspace_Deletion_NameInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Type the name of the workspace, ${i?.name}, to confirm`)
};

export const workspace_deletion_now = /** @type {(inputs: Workspace_Deletion_NowInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nobody gets in any more: no members, API keys, agents or review links.`)
};

export const workspace_deletion_open = /** @type {(inputs: Workspace_Deletion_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Delete workspace`)
};

export const workspace_deletion_password = /** @type {(inputs: Workspace_Deletion_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Deleting a workspace needs your password.`)
};

export const workspace_deletion_posts = /** @type {(inputs: Workspace_Deletion_PostsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Scheduled posts are canceled. A post that is being sent right now may still go out. Posts already on the networks stay there.`)
};

export const workspace_deletion_title = /** @type {(inputs: Workspace_Deletion_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Delete this workspace`)
};

export const workspace_deletion_wrong_name = /** @type {(inputs: Workspace_Deletion_Wrong_NameInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`That is not the name of this workspace.`)
};
/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} Calendar_Add_ChannelInputs */
/** @typedef {{}} Calendar_Approved_UnscheduledInputs */
/** @typedef {{ channel: NonNullable<unknown>, network: NonNullable<unknown> }} Calendar_Channel_NetworkInputs */
/** @typedef {{ channel: NonNullable<unknown>, state: NonNullable<unknown> }} Calendar_Channel_StateInputs */
/** @typedef {{ time: NonNullable<unknown>, channel: NonNullable<unknown>, state: NonNullable<unknown>, text: NonNullable<unknown> }} Calendar_Chip_LabelInputs */
/** @typedef {{ time: NonNullable<unknown>, channels: NonNullable<unknown>, text: NonNullable<unknown> }} Calendar_Chip_Label_MixedInputs */
/** @typedef {{ label: NonNullable<unknown>, note: NonNullable<unknown> }} Calendar_Chip_NoteInputs */
/** @typedef {{ label: NonNullable<unknown>, tags: NonNullable<unknown> }} Calendar_Chip_TagsInputs */
/** @typedef {{}} Calendar_CloseInputs */
/** @typedef {{ channels: NonNullable<unknown> }} Calendar_Close_ToInputs */
/** @typedef {{ when: NonNullable<unknown> }} Calendar_Copy_BodyInputs */
/** @typedef {{}} Calendar_Copy_CancelInputs */
/** @typedef {{}} Calendar_Copy_HintInputs */
/** @typedef {{}} Calendar_Copy_TitleInputs */
/** @typedef {{}} Calendar_Cover_Not_SetInputs */
/** @typedef {{}} Calendar_Cover_UnclearInputs */
/** @typedef {{}} Calendar_Create_PostInputs */
/** @typedef {{}} Calendar_CustomizedInputs */
/** @typedef {{ channels: NonNullable<unknown> }} Calendar_Customized_ForInputs */
/** @typedef {{}} Calendar_Day_EmptyInputs */
/** @typedef {{ when: NonNullable<unknown> }} Calendar_Draft_UpdatedInputs */
/** @typedef {{}} Calendar_DraftsInputs */
/** @typedef {{}} Calendar_Drafts_EmptyInputs */
/** @typedef {{}} Calendar_Entry_OpenInputs */
/** @typedef {{ text: NonNullable<unknown> }} Calendar_Entry_OptionsInputs */
/** @typedef {{}} Calendar_Entry_PreviewInputs */
/** @typedef {{}} Calendar_Import_ChannelsInputs */
/** @typedef {{}} Calendar_Import_Channels_HintInputs */
/** @typedef {{}} Calendar_Import_CheckingInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Calendar_Import_Error_ChannelInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Calendar_Import_Error_Channel_MediaInputs */
/** @typedef {{}} Calendar_Import_Error_ChannelsInputs */
/** @typedef {{ name: NonNullable<unknown> }} Calendar_Import_Error_ColumnInputs */
/** @typedef {{ name: NonNullable<unknown> }} Calendar_Import_Error_Column_TwiceInputs */
/** @typedef {{}} Calendar_Import_Error_DateInputs */
/** @typedef {{}} Calendar_Import_Error_Date_HalfInputs */
/** @typedef {{}} Calendar_Import_Error_EmptyInputs */
/** @typedef {{}} Calendar_Import_Error_EncodingInputs */
/** @typedef {{}} Calendar_Import_Error_FieldsInputs */
/** @typedef {{ handle: NonNullable<unknown> }} Calendar_Import_Error_HandleInputs */
/** @typedef {{ handle: NonNullable<unknown> }} Calendar_Import_Error_Handle_TwiceInputs */
/** @typedef {{ channel: NonNullable<unknown>, status: NonNullable<unknown> }} Calendar_Import_Error_InactiveInputs */
/** @typedef {{ host: NonNullable<unknown> }} Calendar_Import_Error_Media_FailedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_Import_Error_Media_File_Too_ManyInputs */
/** @typedef {{}} Calendar_Import_Error_Media_LinkInputs */
/** @typedef {{}} Calendar_Import_Error_Media_MixInputs */
/** @typedef {{}} Calendar_Import_Error_Media_Rate_LimitedInputs */
/** @typedef {{ host: NonNullable<unknown> }} Calendar_Import_Error_Media_RejectedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_Import_Error_Media_Too_ManyInputs */
/** @typedef {{}} Calendar_Import_Error_QuoteInputs */
/** @typedef {{}} Calendar_Import_Error_ReadInputs */
/** @typedef {{}} Calendar_Import_Error_TextInputs */
/** @typedef {{}} Calendar_Import_Error_Text_ColumnInputs */
/** @typedef {{}} Calendar_Import_Error_Too_LargeInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_Import_Error_Too_ManyInputs */
/** @typedef {{}} Calendar_Import_ExampleInputs */
/** @typedef {{}} Calendar_Import_Example_FirstInputs */
/** @typedef {{}} Calendar_Import_Example_MediaInputs */
/** @typedef {{}} Calendar_Import_Example_QueueInputs */
/** @typedef {{}} Calendar_Import_Fetch_StopInputs */
/** @typedef {{}} Calendar_Import_Fetch_StoppedInputs */
/** @typedef {{ current: NonNullable<unknown>, total: NonNullable<unknown> }} Calendar_Import_FetchingInputs */
/** @typedef {{}} Calendar_Import_FileInputs */
/** @typedef {{}} Calendar_Import_ImportingInputs */
/** @typedef {{}} Calendar_Import_IntroInputs */
/** @typedef {{ channel: NonNullable<unknown>, problem: NonNullable<unknown> }} Calendar_Import_Issue_ChannelInputs */
/** @typedef {{}} Calendar_Import_Issue_Not_FoundInputs */
/** @typedef {{}} Calendar_Import_Issue_Out_Of_ScopeInputs */
/** @typedef {{}} Calendar_Import_Issue_Scope_MissingInputs */
/** @typedef {{ line: NonNullable<unknown>, problem: NonNullable<unknown> }} Calendar_Import_LineInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_Import_Media_HintInputs */
/** @typedef {{}} Calendar_Import_No_ChannelsInputs */
/** @typedef {{}} Calendar_Import_OpenInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_Import_ProblemsInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_Import_ReadyInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_Import_RequestedInputs */
/** @typedef {{}} Calendar_Import_Requested_QueueInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_Import_ScheduledInputs */
/** @typedef {{}} Calendar_Import_SubmitInputs */
/** @typedef {{}} Calendar_Import_TitleInputs */
/** @typedef {{}} Calendar_Load_FailedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_MoreInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_More_ChannelsInputs */
/** @typedef {{}} Calendar_Move_ApprovalInputs */
/** @typedef {{}} Calendar_Move_ChangedInputs */
/** @typedef {{}} Calendar_Move_DuplicateInputs */
/** @typedef {{}} Calendar_Move_FailedInputs */
/** @typedef {{}} Calendar_Move_HintInputs */
/** @typedef {{}} Calendar_Move_In_PastInputs */
/** @typedef {{}} Calendar_Move_ReapprovalInputs */
/** @typedef {{}} Calendar_Move_UnavailableInputs */
/** @typedef {{ when: NonNullable<unknown> }} Calendar_MovedInputs */
/** @typedef {{}} Calendar_Moved_StandingInputs */
/** @typedef {{}} Calendar_NavigationInputs */
/** @typedef {{ when: NonNullable<unknown> }} Calendar_New_Post_AtInputs */
/** @typedef {{}} Calendar_Next_DayInputs */
/** @typedef {{}} Calendar_Next_MonthInputs */
/** @typedef {{}} Calendar_Next_WeekInputs */
/** @typedef {{ when: NonNullable<unknown>, tz: NonNullable<unknown> }} Calendar_Own_TimeInputs */
/** @typedef {{}} Calendar_Previous_DayInputs */
/** @typedef {{}} Calendar_Previous_MonthInputs */
/** @typedef {{}} Calendar_Previous_WeekInputs */
/** @typedef {{}} Calendar_Select_ClearInputs */
/** @typedef {{ max: NonNullable<unknown> }} Calendar_Select_MaxInputs */
/** @typedef {{ text: NonNullable<unknown> }} Calendar_Select_PostInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_SelectedInputs */
/** @typedef {{}} Calendar_Share_ActionInputs */
/** @typedef {{}} Calendar_Share_CancelInputs */
/** @typedef {{}} Calendar_Share_CommentInputs */
/** @typedef {{}} Calendar_Share_CopiedInputs */
/** @typedef {{}} Calendar_Share_CopyInputs */
/** @typedef {{}} Calendar_Share_Copy_FailedInputs */
/** @typedef {{}} Calendar_Share_DecideInputs */
/** @typedef {{}} Calendar_Share_Decide_HintInputs */
/** @typedef {{}} Calendar_Share_Decide_OffInputs */
/** @typedef {{}} Calendar_Share_Decide_SomeInputs */
/** @typedef {{}} Calendar_Share_DoneInputs */
/** @typedef {{}} Calendar_Share_EmailInputs */
/** @typedef {{}} Calendar_Share_Email_HintInputs */
/** @typedef {{}} Calendar_Share_Email_InvalidInputs */
/** @typedef {{}} Calendar_Share_Email_MissingInputs */
/** @typedef {{}} Calendar_Share_ExpiryInputs */
/** @typedef {{}} Calendar_Share_Expiry_HintInputs */
/** @typedef {{}} Calendar_Share_Expiry_RangeInputs */
/** @typedef {{}} Calendar_Share_ForbiddenInputs */
/** @typedef {{}} Calendar_Share_Forbidden_DecideInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_Share_IntroInputs */
/** @typedef {{ count: NonNullable<unknown> }} Calendar_Share_Intro_ViewInputs */
/** @typedef {{ email: NonNullable<unknown> }} Calendar_Share_InvitedInputs */
/** @typedef {{}} Calendar_Share_Is_MemberInputs */
/** @typedef {{}} Calendar_Share_LanguageInputs */
/** @typedef {{}} Calendar_Share_Mail_UnavailableInputs */
/** @typedef {{}} Calendar_Share_NameInputs */
/** @typedef {{}} Calendar_Share_No_DestinationsInputs */
/** @typedef {{}} Calendar_Share_Not_FoundInputs */
/** @typedef {{ email: NonNullable<unknown> }} Calendar_Share_Not_InvitedInputs */
/** @typedef {{}} Calendar_Share_OnceInputs */
/** @typedef {{}} Calendar_Share_PasswordInputs */
/** @typedef {{}} Calendar_Share_Ready_TitleInputs */
/** @typedef {{}} Calendar_Share_SubmitInputs */
/** @typedef {{}} Calendar_Sidebar_CollapseInputs */
/** @typedef {{}} Calendar_Sidebar_ExpandInputs */
/** @typedef {{}} Calendar_Tag_CurrentInputs */
/** @typedef {{}} Calendar_Tag_FilterInputs */
/** @typedef {{}} Calendar_Tag_GoneInputs */
/** @typedef {{}} Calendar_Tags_AllInputs */
/** @typedef {{ tz: NonNullable<unknown> }} Calendar_Time_ZoneInputs */
/** @typedef {{}} Calendar_TodayInputs */
/** @typedef {{}} Calendar_TruncatedInputs */
/** @typedef {{}} Calendar_UndoInputs */
/** @typedef {{}} Calendar_View_ListInputs */
/** @typedef {{}} Calendar_View_MonthInputs */
/** @typedef {{}} Calendar_View_WeekInputs */
/** @typedef {{}} Calendar_ViewsInputs */
/** @typedef {{}} Calendar_WaitingInputs */
/** @typedef {{}} Calendar_Waiting_ApprovalInputs */
/** @typedef {{}} Home_Empty_BodyInputs */
/** @typedef {{}} Home_Empty_TitleInputs */
/** @typedef {{}} Nav_New_PostInputs */
/** @typedef {{}} Onboarding_Agent_ApprovedInputs */
/** @typedef {{}} Onboarding_Agent_DraftInputs */
/** @typedef {{}} Onboarding_Agent_PublishedInputs */
/** @typedef {{}} Onboarding_Api_KeyInputs */
/** @typedef {{}} Onboarding_ChannelInputs */
/** @typedef {{ done: NonNullable<unknown> }} Onboarding_CountInputs */
/** @typedef {{}} Onboarding_DoneInputs */
/** @typedef {{}} Onboarding_HideInputs */
/** @typedef {{}} Onboarding_StepsInputs */
/** @typedef {{}} Onboarding_TitleInputs */
/** @typedef {{ count: NonNullable<unknown> }} Posts_ScheduledInputs */
import * as __paraglideRegistry from "../registry.js"


export const calendar_add_channel = /** @type {(inputs: Calendar_Add_ChannelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Add channel`)
};

export const calendar_approved_unscheduled = /** @type {(inputs: Calendar_Approved_UnscheduledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Approved, not scheduled`)
};

export const calendar_channel_network = /** @type {(inputs: Calendar_Channel_NetworkInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel} on ${i?.network}`)
};

export const calendar_channel_state = /** @type {(inputs: Calendar_Channel_StateInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.state}`)
};

export const calendar_chip_label = /** @type {(inputs: Calendar_Chip_LabelInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.time}, ${i?.channel}, ${i?.state}: ${i?.text}`)
};

export const calendar_chip_label_mixed = /** @type {(inputs: Calendar_Chip_Label_MixedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.time}, ${i?.channels}: ${i?.text}`)
};

export const calendar_chip_note = /** @type {(inputs: Calendar_Chip_NoteInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.label}. ${i?.note}`)
};

export const calendar_chip_tags = /** @type {(inputs: Calendar_Chip_TagsInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.label}. Tags: ${i?.tags}`)
};

export const calendar_close = /** @type {(inputs: Calendar_CloseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Close to another post`)
};

export const calendar_close_to = /** @type {(inputs: Calendar_Close_ToInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Less than half an hour from another post on ${i?.channels}`)
};

export const calendar_copy_body = /** @type {(inputs: Calendar_Copy_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`A published post can't be moved. You can make a copy for ${i?.when} and change it before you schedule it.`)
};

export const calendar_copy_cancel = /** @type {(inputs: Calendar_Copy_CancelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cancel`)
};

export const calendar_copy_hint = /** @type {(inputs: Calendar_Copy_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This post is already published. Shift and the arrow keys offer a copy for another day, today at the earliest.`)
};

export const calendar_copy_title = /** @type {(inputs: Calendar_Copy_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Duplicate this post?`)
};

export const calendar_cover_not_set = /** @type {(inputs: Calendar_Cover_Not_SetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cover not set`)
};

export const calendar_cover_unclear = /** @type {(inputs: Calendar_Cover_UnclearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Check the cover`)
};

export const calendar_create_post = /** @type {(inputs: Calendar_Create_PostInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Create post`)
};

export const calendar_customized = /** @type {(inputs: Calendar_CustomizedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Customized`)
};

export const calendar_customized_for = /** @type {(inputs: Calendar_Customized_ForInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Customized for ${i?.channels}`)
};

export const calendar_day_empty = /** @type {(inputs: Calendar_Day_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nothing planned`)
};

export const calendar_draft_updated = /** @type {(inputs: Calendar_Draft_UpdatedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Edited ${i?.when}`)
};

export const calendar_drafts = /** @type {(inputs: Calendar_DraftsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Drafts`)
};

export const calendar_drafts_empty = /** @type {(inputs: Calendar_Drafts_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No drafts.`)
};

export const calendar_entry_open = /** @type {(inputs: Calendar_Entry_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Open`)
};

export const calendar_entry_options = /** @type {(inputs: Calendar_Entry_OptionsInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Post options: ${i?.text}`)
};

export const calendar_entry_preview = /** @type {(inputs: Calendar_Entry_PreviewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Preview`)
};

export const calendar_import_channels = /** @type {(inputs: Calendar_Import_ChannelsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Default channels`)
};

export const calendar_import_channels_hint = /** @type {(inputs: Calendar_Import_Channels_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`For rows whose channels column is empty. In the column, list channel handles separated by commas or spaces.`)
};

export const calendar_import_checking = /** @type {(inputs: Calendar_Import_CheckingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Checking the file…`)
};

export const calendar_import_error_channel = /** @type {(inputs: Calendar_Import_Error_ChannelInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel} can't publish a text-only post.`)
};

export const calendar_import_error_channel_media = /** @type {(inputs: Calendar_Import_Error_Channel_MediaInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel} can't publish this media.`)
};

export const calendar_import_error_channels = /** @type {(inputs: Calendar_Import_Error_ChannelsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Fill in the channels column or pick default channels.`)
};

export const calendar_import_error_column = /** @type {(inputs: Calendar_Import_Error_ColumnInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Unknown column “${i?.name}”. Use text, channels, date, time and media.`)
};

export const calendar_import_error_column_twice = /** @type {(inputs: Calendar_Import_Error_Column_TwiceInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The column “${i?.name}” appears twice.`)
};

export const calendar_import_error_date = /** @type {(inputs: Calendar_Import_Error_DateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Write the date as 2026-12-31 or 31.12.2026 and the time as 9:30, 09:30 or 09:30:00.`)
};

export const calendar_import_error_date_half = /** @type {(inputs: Calendar_Import_Error_Date_HalfInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Fill in both the date and the time, or leave both empty.`)
};

export const calendar_import_error_empty = /** @type {(inputs: Calendar_Import_Error_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The file has no posts.`)
};

export const calendar_import_error_encoding = /** @type {(inputs: Calendar_Import_Error_EncodingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The file isn't saved as UTF-8. In Excel, use Save As and pick the type “CSV UTF-8”.`)
};

export const calendar_import_error_fields = /** @type {(inputs: Calendar_Import_Error_FieldsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This row has more fields than the header.`)
};

export const calendar_import_error_handle = /** @type {(inputs: Calendar_Import_Error_HandleInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`No channel has the handle “${i?.handle}”.`)
};

export const calendar_import_error_handle_twice = /** @type {(inputs: Calendar_Import_Error_Handle_TwiceInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`More than one channel has the handle “${i?.handle}”.`)
};

export const calendar_import_error_inactive = /** @type {(inputs: Calendar_Import_Error_InactiveInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.status}`)
};

export const calendar_import_error_media_failed = /** @type {(inputs: Calendar_Import_Error_Media_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The media link on ${i?.host} couldn't be fetched.`)
};

export const calendar_import_error_media_file_too_many = /** @type {(inputs: Calendar_Import_Error_Media_File_Too_ManyInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`The file has more than ${i?.count} media link. Split it into smaller files.`);
	return /** @type {LocalizedString} */ (`The file has more than ${i?.count} media links. Split it into smaller files.`)
};

export const calendar_import_error_media_link = /** @type {(inputs: Calendar_Import_Error_Media_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Media links must be https links, such as https://example.com/photo.jpg.`)
};

export const calendar_import_error_media_mix = /** @type {(inputs: Calendar_Import_Error_Media_MixInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A post can have images or one video, not both.`)
};

export const calendar_import_error_media_rate_limited = /** @type {(inputs: Calendar_Import_Error_Media_Rate_LimitedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Too many media links are being imported right now. Pick the file again later to continue.`)
};

export const calendar_import_error_media_rejected = /** @type {(inputs: Calendar_Import_Error_Media_RejectedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The media from ${i?.host} can't be used.`)
};

export const calendar_import_error_media_too_many = /** @type {(inputs: Calendar_Import_Error_Media_Too_ManyInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`A row can have at most ${i?.count} media link.`);
	return /** @type {LocalizedString} */ (`A row can have at most ${i?.count} media links.`)
};

export const calendar_import_error_quote = /** @type {(inputs: Calendar_Import_Error_QuoteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A quoted field isn't closed.`)
};

export const calendar_import_error_read = /** @type {(inputs: Calendar_Import_Error_ReadInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The file couldn't be read.`)
};

export const calendar_import_error_text = /** @type {(inputs: Calendar_Import_Error_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The text is empty.`)
};

export const calendar_import_error_text_column = /** @type {(inputs: Calendar_Import_Error_Text_ColumnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The file needs a text column.`)
};

export const calendar_import_error_too_large = /** @type {(inputs: Calendar_Import_Error_Too_LargeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The file is too large to import at once. Split it into smaller files and import them one by one.`)
};

export const calendar_import_error_too_many = /** @type {(inputs: Calendar_Import_Error_Too_ManyInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`The file has more than ${i?.count} post. Split it into smaller files.`);
	return /** @type {LocalizedString} */ (`The file has more than ${i?.count} posts. Split it into smaller files.`)
};

export const calendar_import_example = /** @type {(inputs: Calendar_Import_ExampleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Download example CSV`)
};

export const calendar_import_example_first = /** @type {(inputs: Calendar_Import_Example_FirstInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hello! This post goes out at the date and time given.`)
};

export const calendar_import_example_media = /** @type {(inputs: Calendar_Import_Example_MediaInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The media link in the example is a placeholder and won't fetch. Put in your own link or leave the column empty.`)
};

export const calendar_import_example_queue = /** @type {(inputs: Calendar_Import_Example_QueueInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This post takes the next free slot in the queue.`)
};

export const calendar_import_fetch_stop = /** @type {(inputs: Calendar_Import_Fetch_StopInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stop fetching`)
};

export const calendar_import_fetch_stopped = /** @type {(inputs: Calendar_Import_Fetch_StoppedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Fetching stopped. Links that were already sent still finish in the media library. Pick the file again to continue.`)
};

export const calendar_import_fetching = /** @type {(inputs: Calendar_Import_FetchingInputs) => LocalizedString} */ (i) => {
	const totalPlural = __paraglideRegistry.plural("en", i?.total, {}, true);
	if (totalPlural === "one") return /** @type {LocalizedString} */ (`Fetching media: link ${i?.current} of ${i?.total}…`);
	return /** @type {LocalizedString} */ (`Fetching media: link ${i?.current} of ${i?.total}…`)
};

export const calendar_import_file = /** @type {(inputs: Calendar_Import_FileInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`CSV file`)
};

export const calendar_import_importing = /** @type {(inputs: Calendar_Import_ImportingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Importing…`)
};

export const calendar_import_intro = /** @type {(inputs: Calendar_Import_IntroInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Each row becomes one post. Use the columns text, channels, date, time and media; only text is required. A row without a date and time goes to each channel's queue.`)
};

export const calendar_import_issue_channel = /** @type {(inputs: Calendar_Import_Issue_ChannelInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.problem}`)
};

export const calendar_import_issue_not_found = /** @type {(inputs: Calendar_Import_Issue_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The channel wasn't found. It may have been removed.`)
};

export const calendar_import_issue_out_of_scope = /** @type {(inputs: Calendar_Import_Issue_Out_Of_ScopeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You don't have access to this channel.`)
};

export const calendar_import_issue_scope_missing = /** @type {(inputs: Calendar_Import_Issue_Scope_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your access doesn't allow posting here.`)
};

export const calendar_import_line = /** @type {(inputs: Calendar_Import_LineInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Line ${i?.line}: ${i?.problem}`)
};

export const calendar_import_media_hint = /** @type {(inputs: Calendar_Import_Media_HintInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`In the media column, list up to ${i?.count} https link, separated by spaces or |. Links are fetched into the media library before the file is checked.`);
	return /** @type {LocalizedString} */ (`In the media column, list up to ${i?.count} https links, separated by spaces or |. Links are fetched into the media library before the file is checked.`)
};

export const calendar_import_no_channels = /** @type {(inputs: Calendar_Import_No_ChannelsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No channel can publish a text-only post.`)
};

export const calendar_import_open = /** @type {(inputs: Calendar_Import_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Import CSV`)
};

export const calendar_import_problems = /** @type {(inputs: Calendar_Import_ProblemsInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} problem to fix. Fix the file and pick it again.`);
	return /** @type {LocalizedString} */ (`${i?.count} problems to fix. Fix the file and pick it again.`)
};

export const calendar_import_ready = /** @type {(inputs: Calendar_Import_ReadyInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} post is ready to import.`);
	return /** @type {LocalizedString} */ (`${i?.count} posts are ready to import.`)
};

export const calendar_import_requested = /** @type {(inputs: Calendar_Import_RequestedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} post sent for approval.`);
	return /** @type {LocalizedString} */ (`${i?.count} posts sent for approval.`)
};

export const calendar_import_requested_queue = /** @type {(inputs: Calendar_Import_Requested_QueueInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Posts without a date and time get no slot while they wait. Schedule them once they're approved.`)
};

export const calendar_import_scheduled = /** @type {(inputs: Calendar_Import_ScheduledInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} post scheduled.`);
	return /** @type {LocalizedString} */ (`${i?.count} posts scheduled.`)
};

export const calendar_import_submit = /** @type {(inputs: Calendar_Import_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Import`)
};

export const calendar_import_title = /** @type {(inputs: Calendar_Import_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Import posts from a CSV file`)
};

export const calendar_load_failed = /** @type {(inputs: Calendar_Load_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The calendar couldn't be loaded. Try again.`)
};

export const calendar_more = /** @type {(inputs: Calendar_MoreInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`+${i?.count} more`);
	return /** @type {LocalizedString} */ (`+${i?.count} more`)
};

export const calendar_more_channels = /** @type {(inputs: Calendar_More_ChannelsInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`+${i?.count}`)
};

export const calendar_move_approval = /** @type {(inputs: Calendar_Move_ApprovalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This post needs an approval before it can be moved.`)
};

export const calendar_move_changed = /** @type {(inputs: Calendar_Move_ChangedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Someone else changed this post in the meantime. The calendar now shows the latest version.`)
};

export const calendar_move_duplicate = /** @type {(inputs: Calendar_Move_DuplicateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This post may already be live. Open it to change its time.`)
};

export const calendar_move_failed = /** @type {(inputs: Calendar_Move_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The post couldn't be moved. Try again.`)
};

export const calendar_move_hint = /** @type {(inputs: Calendar_Move_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Shift and the arrow keys move this post by a day or a week. All of its channels move together.`)
};

export const calendar_move_in_past = /** @type {(inputs: Calendar_Move_In_PastInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`That time has already passed. Pick a later day.`)
};

export const calendar_move_reapproval = /** @type {(inputs: Calendar_Move_ReapprovalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`That time is outside the approved window, so the post needs approval again.`)
};

export const calendar_move_unavailable = /** @type {(inputs: Calendar_Move_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This post can't be moved right now. It may already be publishing.`)
};

export const calendar_moved = /** @type {(inputs: Calendar_MovedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Moved to ${i?.when}`)
};

export const calendar_moved_standing = /** @type {(inputs: Calendar_Moved_StandingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The API key can schedule this post again.`)
};

export const calendar_navigation = /** @type {(inputs: Calendar_NavigationInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Move through the calendar`)
};

export const calendar_new_post_at = /** @type {(inputs: Calendar_New_Post_AtInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Create post: ${i?.when}`)
};

export const calendar_next_day = /** @type {(inputs: Calendar_Next_DayInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Next day`)
};

export const calendar_next_month = /** @type {(inputs: Calendar_Next_MonthInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Next month`)
};

export const calendar_next_week = /** @type {(inputs: Calendar_Next_WeekInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Next week`)
};

export const calendar_own_time = /** @type {(inputs: Calendar_Own_TimeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.when} in ${i?.tz}`)
};

export const calendar_previous_day = /** @type {(inputs: Calendar_Previous_DayInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Previous day`)
};

export const calendar_previous_month = /** @type {(inputs: Calendar_Previous_MonthInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Previous month`)
};

export const calendar_previous_week = /** @type {(inputs: Calendar_Previous_WeekInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Previous week`)
};

export const calendar_select_clear = /** @type {(inputs: Calendar_Select_ClearInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Clear`)
};

export const calendar_select_max = /** @type {(inputs: Calendar_Select_MaxInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`At most ${i?.max} posts in one link.`)
};

export const calendar_select_post = /** @type {(inputs: Calendar_Select_PostInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Select for review: ${i?.text}`)
};

export const calendar_selected = /** @type {(inputs: Calendar_SelectedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} post selected`);
	return /** @type {LocalizedString} */ (`${i?.count} posts selected`)
};

export const calendar_share_action = /** @type {(inputs: Calendar_Share_ActionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Share for review`)
};

export const calendar_share_cancel = /** @type {(inputs: Calendar_Share_CancelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Cancel`)
};

export const calendar_share_comment = /** @type {(inputs: Calendar_Share_CommentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`They can comment`)
};

export const calendar_share_copied = /** @type {(inputs: Calendar_Share_CopiedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Link copied`)
};

export const calendar_share_copy = /** @type {(inputs: Calendar_Share_CopyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Copy link`)
};

export const calendar_share_copy_failed = /** @type {(inputs: Calendar_Share_Copy_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Couldn't copy. Select the link and copy it yourself.`)
};

export const calendar_share_decide = /** @type {(inputs: Calendar_Share_DecideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`They can approve or reject`)
};

export const calendar_share_decide_hint = /** @type {(inputs: Calendar_Share_Decide_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Needs your right to approve these posts. They confirm with a code we email them, and their approval counts as yours. For posts that you or your API keys sent for approval, it counts only if requesters can approve their own posts.`)
};

export const calendar_share_decide_off = /** @type {(inputs: Calendar_Share_Decide_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The approval rules don't allow deciding through a review link, so they can't approve or reject. An owner or admin can turn it on under Settings, Approvals. Posts already waiting for approval then need a new request.`)
};

export const calendar_share_decide_some = /** @type {(inputs: Calendar_Share_Decide_SomeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Some approval rules in this workspace don't allow deciding through a review link. They can't approve or reject the posts those rules cover.`)
};

export const calendar_share_done = /** @type {(inputs: Calendar_Share_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Done`)
};

export const calendar_share_email = /** @type {(inputs: Calendar_Share_EmailInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Their email`)
};

export const calendar_share_email_hint = /** @type {(inputs: Calendar_Share_Email_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Someone who isn't a member of this workspace. We email them the link.`)
};

export const calendar_share_email_invalid = /** @type {(inputs: Calendar_Share_Email_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This isn't an email address.`)
};

export const calendar_share_email_missing = /** @type {(inputs: Calendar_Share_Email_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Enter their email.`)
};

export const calendar_share_expiry = /** @type {(inputs: Calendar_Share_ExpiryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The link works until`)
};

export const calendar_share_expiry_hint = /** @type {(inputs: Calendar_Share_Expiry_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`At most 90 days from today.`)
};

export const calendar_share_expiry_range = /** @type {(inputs: Calendar_Share_Expiry_RangeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pick a day from today up to 90 days ahead.`)
};

export const calendar_share_forbidden = /** @type {(inputs: Calendar_Share_ForbiddenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You can't share one of these posts.`)
};

export const calendar_share_forbidden_decide = /** @type {(inputs: Calendar_Share_Forbidden_DecideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`You can't approve one of these posts, so they can't either.`)
};

export const calendar_share_intro = /** @type {(inputs: Calendar_Share_IntroInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`One person outside the workspace sees this post as it stands and can comment on it.`);
	return /** @type {LocalizedString} */ (`One person outside the workspace sees these ${i?.count} posts as they stand and can comment on them.`)
};

export const calendar_share_intro_view = /** @type {(inputs: Calendar_Share_Intro_ViewInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`One person outside the workspace sees this post as it stands.`);
	return /** @type {LocalizedString} */ (`One person outside the workspace sees these ${i?.count} posts as they stand.`)
};

export const calendar_share_invited = /** @type {(inputs: Calendar_Share_InvitedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`We emailed the link to ${i?.email}.`)
};

export const calendar_share_is_member = /** @type {(inputs: Calendar_Share_Is_MemberInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This person is a member of the workspace. Members review in the app.`)
};

export const calendar_share_language = /** @type {(inputs: Calendar_Share_LanguageInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Language of their page`)
};

export const calendar_share_mail_unavailable = /** @type {(inputs: Calendar_Share_Mail_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This server can't send email, so they couldn't get a code. Turn off approving, or set up email first.`)
};

export const calendar_share_name = /** @type {(inputs: Calendar_Share_NameInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Their name (optional)`)
};

export const calendar_share_no_destinations = /** @type {(inputs: Calendar_Share_No_DestinationsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A post has no channel yet. Add a channel to every post first.`)
};

export const calendar_share_not_found = /** @type {(inputs: Calendar_Share_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A post was deleted in the meantime. Refresh and try again.`)
};

export const calendar_share_not_invited = /** @type {(inputs: Calendar_Share_Not_InvitedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`The email to ${i?.email} didn't go out. Send them this link yourself.`)
};

export const calendar_share_once = /** @type {(inputs: Calendar_Share_OnceInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This link is shown only now. You can revoke it under Settings, Review links.`)
};

export const calendar_share_password = /** @type {(inputs: Calendar_Share_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Making a link that lets someone approve needs your password.`)
};

export const calendar_share_ready_title = /** @type {(inputs: Calendar_Share_Ready_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Review link ready`)
};

export const calendar_share_submit = /** @type {(inputs: Calendar_Share_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Make link`)
};

export const calendar_sidebar_collapse = /** @type {(inputs: Calendar_Sidebar_CollapseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hide the channel list`)
};

export const calendar_sidebar_expand = /** @type {(inputs: Calendar_Sidebar_ExpandInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Show the channel list`)
};

export const calendar_tag_current = /** @type {(inputs: Calendar_Tag_CurrentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Selected tag`)
};

export const calendar_tag_filter = /** @type {(inputs: Calendar_Tag_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Filter by tag`)
};

export const calendar_tag_gone = /** @type {(inputs: Calendar_Tag_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Deleted tag`)
};

export const calendar_tags_all = /** @type {(inputs: Calendar_Tags_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`All tags`)
};

export const calendar_time_zone = /** @type {(inputs: Calendar_Time_ZoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Times in ${i?.tz}`)
};

export const calendar_today = /** @type {(inputs: Calendar_TodayInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Today`)
};

export const calendar_truncated = /** @type {(inputs: Calendar_TruncatedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This range has more posts than the calendar can show, so some are missing. Pick a shorter range to see them all.`)
};

export const calendar_undo = /** @type {(inputs: Calendar_UndoInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Undo`)
};

export const calendar_view_list = /** @type {(inputs: Calendar_View_ListInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`List`)
};

export const calendar_view_month = /** @type {(inputs: Calendar_View_MonthInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Month`)
};

export const calendar_view_week = /** @type {(inputs: Calendar_View_WeekInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Week`)
};

export const calendar_views = /** @type {(inputs: Calendar_ViewsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Calendar view`)
};

export const calendar_waiting = /** @type {(inputs: Calendar_WaitingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Waiting`)
};

export const calendar_waiting_approval = /** @type {(inputs: Calendar_Waiting_ApprovalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Waiting for approval`)
};

export const home_empty_body = /** @type {(inputs: Home_Empty_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Posts you schedule will show up here.`)
};

export const home_empty_title = /** @type {(inputs: Home_Empty_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nothing scheduled yet`)
};

export const nav_new_post = /** @type {(inputs: Nav_New_PostInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`New post`)
};

export const onboarding_agent_approved = /** @type {(inputs: Onboarding_Agent_ApprovedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Approve your agent's post`)
};

export const onboarding_agent_draft = /** @type {(inputs: Onboarding_Agent_DraftInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Let your agent write a draft`)
};

export const onboarding_agent_published = /** @type {(inputs: Onboarding_Agent_PublishedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`See it published`)
};

export const onboarding_api_key = /** @type {(inputs: Onboarding_Api_KeyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Create an API key`)
};

export const onboarding_channel = /** @type {(inputs: Onboarding_ChannelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Connect a channel`)
};

export const onboarding_count = /** @type {(inputs: Onboarding_CountInputs) => LocalizedString} */ (i) => {
	const donePlural = __paraglideRegistry.plural("en", i?.done, {}, true);
	if (donePlural === "one") return /** @type {LocalizedString} */ (`${i?.done} of 5 done`);
	return /** @type {LocalizedString} */ (`${i?.done} of 5 done`)
};

export const onboarding_done = /** @type {(inputs: Onboarding_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Done`)
};

export const onboarding_hide = /** @type {(inputs: Onboarding_HideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hide`)
};

export const onboarding_steps = /** @type {(inputs: Onboarding_StepsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`All steps`)
};

export const onboarding_title = /** @type {(inputs: Onboarding_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Get your agent posting`)
};

export const posts_scheduled = /** @type {(inputs: Posts_ScheduledInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} post scheduled`);
	return /** @type {LocalizedString} */ (`${i?.count} posts scheduled`)
};
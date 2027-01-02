/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} Account_LogoutInputs */
/** @typedef {{}} Account_Logout_CodesInputs */
/** @typedef {{}} Account_MenuInputs */
/** @typedef {{ when: NonNullable<unknown> }} Analytics_As_OfInputs */
/** @typedef {{ metric: NonNullable<unknown> }} Analytics_MetricInputs */
/** @typedef {{}} Analytics_MissingInputs */
/** @typedef {{}} Analytics_Not_ReportedInputs */
/** @typedef {{}} Analytics_TitleInputs */
/** @typedef {{}} Analytics_Watch_LateInputs */
/** @typedef {{}} App_NameInputs */
/** @typedef {{}} Approval_ApproveInputs */
/** @typedef {{ when: NonNullable<unknown>, tz: NonNullable<unknown> }} Approval_BoundInputs */
/** @typedef {{}} Approval_Changed_AfterInputs */
/** @typedef {{}} Approval_Changes_RequestedInputs */
/** @typedef {{}} Approval_Error_ClosedInputs */
/** @typedef {{}} Approval_Error_WaitingInputs */
/** @typedef {{}} Approval_Not_ApproverInputs */
/** @typedef {{}} Approval_Note_LabelInputs */
/** @typedef {{}} Approval_Outside_ScheduleInputs */
/** @typedef {{ approved: NonNullable<unknown>, count: NonNullable<unknown> }} Approval_ProgressInputs */
/** @typedef {{}} Approval_Reauth_BodyInputs */
/** @typedef {{}} Approval_Reauth_Body_CodeInputs */
/** @typedef {{}} Approval_Reauth_ConfirmInputs */
/** @typedef {{}} Approval_Reauth_FailedInputs */
/** @typedef {{}} Approval_Reauth_Failed_CodeInputs */
/** @typedef {{}} Approval_Reauth_TitleInputs */
/** @typedef {{}} Approval_RejectInputs */
/** @typedef {{}} Approval_Request_AgainInputs */
/** @typedef {{}} Approval_Request_ChangesInputs */
/** @typedef {{ when: NonNullable<unknown> }} Approval_Requested_By_KeyInputs */
/** @typedef {{ when: NonNullable<unknown> }} Approval_Requested_By_MemberInputs */
/** @typedef {{ when: NonNullable<unknown> }} Approval_Requested_By_YouInputs */
/** @typedef {{}} Approval_Schedule_ApprovedInputs */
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
/** @typedef {{ count: NonNullable<unknown>, ratio: NonNullable<unknown> }} Best_Times_EngagementsInputs */
/** @typedef {{ posts: NonNullable<unknown>, needed: NonNullable<unknown> }} Best_Times_MissingInputs */
/** @typedef {{ count: NonNullable<unknown> }} Best_Times_NoneInputs */
/** @typedef {{}} Best_Times_TitleInputs */
/** @typedef {{ count: NonNullable<unknown>, ratio: NonNullable<unknown> }} Best_Times_ViewsInputs */
/** @typedef {{}} Brand_FilterInputs */
/** @typedef {{}} Brand_Filter_AllInputs */
/** @typedef {{}} Brand_Filter_GoneInputs */
/** @typedef {{}} Brand_NoneInputs */
/** @typedef {{}} Calendar_TitleInputs */
/** @typedef {{}} Calendar_UntitledInputs */
/** @typedef {{}} Calendar_View_DayInputs */
/** @typedef {{}} Change_WaitInputs */
/** @typedef {{}} Channel_Status_ActiveInputs */
/** @typedef {{}} Channel_Status_DisabledInputs */
/** @typedef {{}} Channel_Status_DisconnectedInputs */
/** @typedef {{}} Channel_Status_Needs_ReauthInputs */
/** @typedef {{}} Channels_Brand_ArchivedInputs */
/** @typedef {{}} Channels_Disconnect_DiscordInputs */
/** @typedef {{}} Channels_Disconnect_Discord_BotInputs */
/** @typedef {{}} Channels_Disconnect_GoogleInputs */
/** @typedef {{}} Channels_Disconnect_TelegramInputs */
/** @typedef {{}} Channels_Empty_TitleInputs */
/** @typedef {{ date: NonNullable<unknown> }} Channels_ExpiresInputs */
/** @typedef {{}} CloseInputs */
/** @typedef {{}} Compose_Add_To_QueueInputs */
/** @typedef {{ channels: NonNullable<unknown> }} Compose_Comment_NearInputs */
/** @typedef {{ channel: NonNullable<unknown>, count: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Comment_Too_LongInputs */
/** @typedef {{ channel: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Cover_Issue_Too_LargeInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Compose_Cover_Issue_TypeInputs */
/** @typedef {{}} Compose_DateInputs */
/** @typedef {{ channels: NonNullable<unknown>, network: NonNullable<unknown> }} Compose_Duplicate_TextInputs */
/** @typedef {{}} Compose_Error_ConflictInputs */
/** @typedef {{}} Compose_Error_When_MissingInputs */
/** @typedef {{ position: NonNullable<unknown> }} Compose_Image_PreviewInputs */
/** @typedef {{}} Compose_Image_RemoveInputs */
/** @typedef {{}} Compose_Issue_Comment_EmptyInputs */
/** @typedef {{ channel: NonNullable<unknown>, message: NonNullable<unknown> }} Compose_Issue_On_ChannelInputs */
/** @typedef {{ position: NonNullable<unknown> }} Compose_Issue_Reply_EmptyInputs */
/** @typedef {{ channel: NonNullable<unknown>, network: NonNullable<unknown> }} Compose_Limit_ChannelInputs */
/** @typedef {{ channel: NonNullable<unknown>, chars: NonNullable<unknown> }} Compose_Limit_ForbiddenInputs */
/** @typedef {{ channels: NonNullable<unknown> }} Compose_Limit_NearInputs */
/** @typedef {{ channel: NonNullable<unknown>, count: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Limit_Too_LongInputs */
/** @typedef {{ channel: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Limit_Too_Many_HashtagsInputs */
/** @typedef {{ channel: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Limit_Too_Many_LinksInputs */
/** @typedef {{ channel: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Limit_Too_Many_MentionsInputs */
/** @typedef {{ network: NonNullable<unknown>, count: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Limit_UsageInputs */
/** @typedef {{}} Compose_Preview_TitleInputs */
/** @typedef {{}} Compose_Publish_NowInputs */
/** @typedef {{}} Compose_PublishingInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Compose_Queue_EmptyInputs */
/** @typedef {{ channel: NonNullable<unknown>, when: NonNullable<unknown>, tz: NonNullable<unknown> }} Compose_Queue_NextInputs */
/** @typedef {{ position: NonNullable<unknown>, channels: NonNullable<unknown> }} Compose_Reply_NearInputs */
/** @typedef {{ position: NonNullable<unknown>, channel: NonNullable<unknown>, count: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Reply_Too_LongInputs */
/** @typedef {{ position: NonNullable<unknown>, channel: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Reply_Too_Many_LinksInputs */
/** @typedef {{}} Compose_Request_ApprovalInputs */
/** @typedef {{}} Compose_Requesting_ApprovalInputs */
/** @typedef {{}} Compose_Save_DraftInputs */
/** @typedef {{}} Compose_Saving_DraftInputs */
/** @typedef {{}} Compose_ScheduleInputs */
/** @typedef {{}} Compose_SchedulingInputs */
/** @typedef {{}} Compose_TimeInputs */
/** @typedef {{ tz: NonNullable<unknown> }} Compose_Time_ZoneInputs */
/** @typedef {{}} Compose_Video_Ai_FailedInputs */
/** @typedef {{}} Compose_Video_Ai_SavingInputs */
/** @typedef {{}} Compose_Video_ErrorInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Compose_Video_Issue_AspectInputs */
/** @typedef {{ channel: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Video_Issue_Frame_RateInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Compose_Video_Issue_KindInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Compose_Video_Issue_MetadataInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Compose_Video_Issue_MimeInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Compose_Video_Issue_ResolutionInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Compose_Video_Issue_Resolution_LowInputs */
/** @typedef {{ channel: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Video_Issue_Too_LargeInputs */
/** @typedef {{ channel: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Video_Issue_Too_LongInputs */
/** @typedef {{ channel: NonNullable<unknown>, min: NonNullable<unknown> }} Compose_Video_Issue_Too_ShortInputs */
/** @typedef {{ channel: NonNullable<unknown>, max: NonNullable<unknown> }} Compose_Video_Issue_TotalInputs */
/** @typedef {{}} Compose_Video_Preview_CardInputs */
/** @typedef {{}} Compose_Video_Rejected_Stream_MissingInputs */
/** @typedef {{ max: NonNullable<unknown> }} Compose_Video_Rejected_Too_LargeInputs */
/** @typedef {{ max: NonNullable<unknown> }} Compose_Video_Rejected_Too_LongInputs */
/** @typedef {{ min: NonNullable<unknown> }} Compose_Video_Rejected_Too_ShortInputs */
/** @typedef {{}} Compose_Video_Rejected_UnreadableInputs */
/** @typedef {{}} Compose_Video_WaitInputs */
/** @typedef {{}} Compose_When_TitleInputs */
/** @typedef {{ count: NonNullable<unknown>, channel: NonNullable<unknown>, cost: NonNullable<unknown> }} Compose_X_CostInputs */
/** @typedef {{ price: NonNullable<unknown>, linkPrice: NonNullable<unknown> }} Compose_X_Cost_RatesInputs */
/** @typedef {{ network: NonNullable<unknown> }} Cover_By_HandInputs */
/** @typedef {{ ratio: NonNullable<unknown> }} Cover_PartInputs */
/** @typedef {{ network: NonNullable<unknown> }} Cover_PartsInputs */
/** @typedef {{}} Cover_TitleInputs */
/** @typedef {{}} Cover_UnavailableInputs */
/** @typedef {{ network: NonNullable<unknown> }} Cover_UnusedInputs */
/** @typedef {{}} Destination_State_Awaiting_ManualInputs */
/** @typedef {{}} Destination_State_BlockedInputs */
/** @typedef {{}} Destination_State_CanceledInputs */
/** @typedef {{}} Destination_State_DraftInputs */
/** @typedef {{}} Destination_State_FailedInputs */
/** @typedef {{}} Destination_State_Part_WaitingInputs */
/** @typedef {{}} Destination_State_PublishedInputs */
/** @typedef {{}} Destination_State_PublishingInputs */
/** @typedef {{}} Destination_State_Retry_WaitInputs */
/** @typedef {{}} Destination_State_ScheduledInputs */
/** @typedef {{}} Destination_State_UnconfirmedInputs */
/** @typedef {{}} Destination_State_VerifyingInputs */
/** @typedef {{}} Dialog_CloseInputs */
/** @typedef {{}} DismissInputs */
/** @typedef {{}} Duplicate_AckInputs */
/** @typedef {{}} Duplicate_BodyInputs */
/** @typedef {{}} Duplicate_ConfirmInputs */
/** @typedef {{}} Duplicate_TitleInputs */
/** @typedef {{}} Error_Approval_RequiredInputs */
/** @typedef {{}} Error_ChangedInputs */
/** @typedef {{}} Error_Destination_LiveInputs */
/** @typedef {{}} Error_ForbiddenInputs */
/** @typedef {{}} Error_GenericInputs */
/** @typedef {{}} Error_In_UseInputs */
/** @typedef {{}} Error_Invalid_CredentialsInputs */
/** @typedef {{}} Error_Invalid_RequestInputs */
/** @typedef {{}} Error_Limit_ReachedInputs */
/** @typedef {{}} Error_Logout_FailedInputs */
/** @typedef {{}} Error_Media_ClearedInputs */
/** @typedef {{}} Error_Not_EditableInputs */
/** @typedef {{}} Error_Not_FoundInputs */
/** @typedef {{}} Error_Rate_LimitedInputs */
/** @typedef {{}} Error_Too_LargeInputs */
/** @typedef {{}} Error_Try_AgainInputs */
/** @typedef {{}} Error_UnavailableInputs */
/** @typedef {{}} Error_UnconfirmedInputs */
/** @typedef {{}} Error_Unsupported_TypeInputs */
/** @typedef {{}} Factor_Bar_HideInputs */
/** @typedef {{}} Factor_Bar_TextInputs */
/** @typedef {{}} Group_FilterInputs */
/** @typedef {{}} Group_Filter_AllInputs */
/** @typedef {{}} Group_Filter_GoneInputs */
/** @typedef {{ count: NonNullable<unknown> }} Inbox_BadgeInputs */
/** @typedef {{ count: NonNullable<unknown> }} Inbox_Badge_OverflowInputs */
/** @typedef {{}} Inbox_CancelInputs */
/** @typedef {{}} Inbox_Confirm_BackInputs */
/** @typedef {{}} Inbox_Load_FailedInputs */
/** @typedef {{}} Issue_Alt_Text_RequiredInputs */
/** @typedef {{}} Issue_Alt_Text_Too_LongInputs */
/** @typedef {{}} Issue_Aspect_Out_Of_RangeInputs */
/** @typedef {{}} Issue_Board_GoneInputs */
/** @typedef {{}} Issue_Business_Account_RequiredInputs */
/** @typedef {{}} Issue_Cover_After_The_EndInputs */
/** @typedef {{}} Issue_Cover_Too_LargeInputs */
/** @typedef {{}} Issue_Cover_Too_Many_MomentsInputs */
/** @typedef {{}} Issue_Cover_Too_SlowInputs */
/** @typedef {{}} Issue_Cover_Type_UnsupportedInputs */
/** @typedef {{}} Issue_Cover_UnreadableInputs */
/** @typedef {{}} Issue_Credits_DepletedInputs */
/** @typedef {{}} Issue_Delay_Needs_AutomaticInputs */
/** @typedef {{}} Issue_Delay_Not_AllowedInputs */
/** @typedef {{}} Issue_Delays_Too_LongInputs */
/** @typedef {{}} Issue_Duration_Too_LongInputs */
/** @typedef {{}} Issue_Duration_Too_ShortInputs */
/** @typedef {{}} Issue_File_Too_LargeInputs */
/** @typedef {{}} Issue_Forbidden_CharactersInputs */
/** @typedef {{}} Issue_Forum_Channel_UnsupportedInputs */
/** @typedef {{}} Issue_Frame_Rate_Too_HighInputs */
/** @typedef {{}} Issue_GenericInputs */
/** @typedef {{}} Issue_Image_Sides_Too_LongInputs */
/** @typedef {{}} Issue_Image_Too_NarrowInputs */
/** @typedef {{}} Issue_Image_Too_WideInputs */
/** @typedef {{}} Issue_In_PastInputs */
/** @typedef {{}} Issue_Invalid_Item_RolesInputs */
/** @typedef {{}} Issue_Invalid_RepeatInputs */
/** @typedef {{}} Issue_Invalid_Time_ZoneInputs */
/** @typedef {{}} Issue_Item_EmptyInputs */
/** @typedef {{}} Issue_Media_ClearedInputs */
/** @typedef {{}} Issue_Media_Kind_UnsupportedInputs */
/** @typedef {{}} Issue_Media_Metadata_MissingInputs */
/** @typedef {{}} Issue_Media_Not_AllowedInputs */
/** @typedef {{}} Issue_Media_RepeatedInputs */
/** @typedef {{}} Issue_Media_Total_Too_LargeInputs */
/** @typedef {{}} Issue_Mime_UnsupportedInputs */
/** @typedef {{}} Issue_Missing_AccessInputs */
/** @typedef {{}} Issue_Missing_PermissionsInputs */
/** @typedef {{}} Issue_Mixed_Media_UnsupportedInputs */
/** @typedef {{}} Issue_No_ItemsInputs */
/** @typedef {{}} Issue_Not_ReadyInputs */
/** @typedef {{}} Issue_Post_Type_UnavailableInputs */
/** @typedef {{}} Issue_Provider_UnavailableInputs */
/** @typedef {{}} Issue_Queue_EmptyInputs */
/** @typedef {{}} Issue_Queue_FullInputs */
/** @typedef {{}} Issue_Repeat_BlockedInputs */
/** @typedef {{}} Issue_Repeat_Manual_OnlyInputs */
/** @typedef {{}} Issue_Resolution_Too_HighInputs */
/** @typedef {{}} Issue_Resolution_Too_LowInputs */
/** @typedef {{}} Issue_Rest_Too_LateInputs */
/** @typedef {{}} Issue_Setting_RequiredInputs */
/** @typedef {{}} Issue_Tag_UnknownInputs */
/** @typedef {{}} Issue_Text_Too_LongInputs */
/** @typedef {{}} Issue_Too_Few_MediaInputs */
/** @typedef {{}} Issue_Too_LargeInputs */
/** @typedef {{}} Issue_Too_Many_HashtagsInputs */
/** @typedef {{}} Issue_Too_Many_LinksInputs */
/** @typedef {{}} Issue_Too_Many_MediaInputs */
/** @typedef {{}} Issue_Too_Many_MentionsInputs */
/** @typedef {{}} Issue_Too_Many_VideosInputs */
/** @typedef {{}} Issue_Unknown_Post_TypeInputs */
/** @typedef {{}} LoadingInputs */
/** @typedef {{}} Locale_CsInputs */
/** @typedef {{}} Locale_EnInputs */
/** @typedef {{}} Locale_LabelInputs */
/** @typedef {{}} Locale_Save_FailedInputs */
/** @typedef {{}} Locale_SkInputs */
/** @typedef {{}} Login_Changes_UnsureInputs */
/** @typedef {{}} Login_Code_App_HintInputs */
/** @typedef {{}} Login_Code_App_OffInputs */
/** @typedef {{}} Login_Code_App_Off_SessionInputs */
/** @typedef {{}} Login_Code_BackInputs */
/** @typedef {{}} Login_Code_ExpiredInputs */
/** @typedef {{}} Login_Code_IncorrectInputs */
/** @typedef {{}} Login_Code_LabelInputs */
/** @typedef {{}} Login_Code_NoneInputs */
/** @typedef {{}} Login_Code_Passkey_OnlyInputs */
/** @typedef {{}} Login_Code_Recovery_HintInputs */
/** @typedef {{}} Login_Code_Recovery_IncorrectInputs */
/** @typedef {{}} Login_Code_Recovery_LabelInputs */
/** @typedef {{}} Login_Code_TitleInputs */
/** @typedef {{}} Login_Code_Use_AppInputs */
/** @typedef {{}} Login_Code_Use_RecoveryInputs */
/** @typedef {{}} Login_EmailInputs */
/** @typedef {{}} Login_Factor_UnsureInputs */
/** @typedef {{}} Login_New_HereInputs */
/** @typedef {{}} Login_OrInputs */
/** @typedef {{}} Login_PasskeyInputs */
/** @typedef {{}} Login_Passkey_FailedInputs */
/** @typedef {{}} Login_PasswordInputs */
/** @typedef {{}} Login_Password_SetInputs */
/** @typedef {{}} Login_Password_UnsureInputs */
/** @typedef {{}} Login_Session_ExpiredInputs */
/** @typedef {{}} Login_SubmitInputs */
/** @typedef {{}} Login_SubmittingInputs */
/** @typedef {{}} Login_SubtitleInputs */
/** @typedef {{}} Login_TitleInputs */
/** @typedef {{}} Media_DownloadInputs */
/** @typedef {{}} Media_Download_FailedInputs */
/** @typedef {{}} Media_Download_SlowInputs */
/** @typedef {{}} Nav_ChannelsInputs */
/** @typedef {{}} Nav_InboxInputs */
/** @typedef {{}} Nav_LabelInputs */
/** @typedef {{}} Nav_MediaInputs */
/** @typedef {{}} No_Workspace_AccountInputs */
/** @typedef {{}} No_Workspace_BodyInputs */
/** @typedef {{}} No_Workspace_TitleInputs */
/** @typedef {{}} Not_Found_BackInputs */
/** @typedef {{}} Not_Found_TitleInputs */
/** @typedef {{}} Notification_Approval_RequestedInputs */
/** @typedef {{}} Notification_ApprovedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Awaiting_ManualInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_ExpiringInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_FailedInputs */
/** @typedef {{}} Notification_GenericInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Needs_ReauthInputs */
/** @typedef {{}} Notification_RejectedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Rest_StoppedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Review_ApprovedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Review_Changes_RequestedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Review_CommentedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Review_RejectedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Standing_Agent_EndedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Standing_RevokedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Standing_UsedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_Standing_VoidedInputs */
/** @typedef {{ account: NonNullable<unknown> }} Notification_UnconfirmedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Notifications_ButtonInputs */
/** @typedef {{}} Notifications_EmptyInputs */
/** @typedef {{}} Notifications_Mark_AllInputs */
/** @typedef {{}} Notifications_Mark_FailedInputs */
/** @typedef {{}} Notifications_OlderInputs */
/** @typedef {{}} Notifications_TitleInputs */
/** @typedef {{}} Notifications_UnreadInputs */
/** @typedef {{}} Page_FailedInputs */
/** @typedef {{}} Page_ReloadInputs */
/** @typedef {{ count: NonNullable<unknown> }} Password_Min_LengthInputs */
/** @typedef {{}} Password_Too_LongInputs */
/** @typedef {{}} Password_UnchangedInputs */
/** @typedef {{}} Post_Action_DeleteInputs */
/** @typedef {{}} Post_Action_DuplicateInputs */
/** @typedef {{}} Post_Action_EditInputs */
/** @typedef {{}} Post_Action_StatsInputs */
/** @typedef {{}} Post_Delete_BodyInputs */
/** @typedef {{}} Post_Delete_ConfirmInputs */
/** @typedef {{}} Post_Delete_ForbiddenInputs */
/** @typedef {{}} Post_Delete_KeepInputs */
/** @typedef {{}} Post_Delete_LiveInputs */
/** @typedef {{ count: NonNullable<unknown> }} Post_Delete_PublishedInputs */
/** @typedef {{}} Post_Delete_TitleInputs */
/** @typedef {{ count: NonNullable<unknown> }} Post_Delete_UnconfirmedInputs */
/** @typedef {{}} Post_DeletedInputs */
/** @typedef {{}} Post_Destinations_TitleInputs */
/** @typedef {{}} Post_Discard_BodyInputs */
/** @typedef {{}} Post_Discard_ConfirmInputs */
/** @typedef {{}} Post_Discard_KeepInputs */
/** @typedef {{}} Post_Discard_TitleInputs */
/** @typedef {{}} Post_Edit_TitleInputs */
/** @typedef {{ count: NonNullable<unknown> }} Post_ImagesInputs */
/** @typedef {{}} Post_New_TitleInputs */
/** @typedef {{}} Post_Not_FoundInputs */
/** @typedef {{}} Post_Preview_EmptyInputs */
/** @typedef {{}} Post_Preview_TitleInputs */
/** @typedef {{ when: NonNullable<unknown> }} Post_Scheduled_AtInputs */
/** @typedef {{ kind: NonNullable<unknown> }} Post_Short_Link_FailedInputs */
/** @typedef {{}} Post_Short_Link_PendingInputs */
/** @typedef {{}} Post_Short_Links_TitleInputs */
/** @typedef {{}} Post_Summary_CanceledInputs */
/** @typedef {{}} Post_Summary_Completed_AllInputs */
/** @typedef {{}} Post_Summary_Completed_FailedInputs */
/** @typedef {{}} Post_Summary_Completed_PartialInputs */
/** @typedef {{}} Post_Summary_DraftInputs */
/** @typedef {{}} Post_Summary_In_ProgressInputs */
/** @typedef {{}} Post_Summary_In_ReviewInputs */
/** @typedef {{}} Post_Summary_Needs_ActionInputs */
/** @typedef {{}} Post_Summary_ScheduledInputs */
/** @typedef {{}} Post_TitleInputs */
/** @typedef {{}} Post_ViewInputs */
/** @typedef {{ network: NonNullable<unknown> }} Post_View_OnInputs */
/** @typedef {{}} Provider_BlueskyInputs */
/** @typedef {{}} Provider_DiscordInputs */
/** @typedef {{}} Provider_Discord_BotInputs */
/** @typedef {{}} Provider_FacebookInputs */
/** @typedef {{}} Provider_InstagramInputs */
/** @typedef {{}} Provider_LinkedinInputs */
/** @typedef {{}} Provider_MastodonInputs */
/** @typedef {{}} Provider_PinterestInputs */
/** @typedef {{}} Provider_TelegramInputs */
/** @typedef {{}} Provider_ThreadsInputs */
/** @typedef {{}} Provider_TiktokInputs */
/** @typedef {{}} Provider_X_ComInputs */
/** @typedef {{}} Provider_YoutubeInputs */
/** @typedef {{}} Queue_ZoneInputs */
/** @typedef {{}} Reason_Account_DisabledInputs */
/** @typedef {{}} Reason_Account_DisconnectedInputs */
/** @typedef {{}} Reason_Account_Needs_ReauthInputs */
/** @typedef {{}} Reason_Account_Out_Of_ScopeInputs */
/** @typedef {{}} Reason_Ambiguous_ResponseInputs */
/** @typedef {{}} Reason_App_Credentials_InvalidInputs */
/** @typedef {{}} Reason_Async_Give_UpInputs */
/** @typedef {{}} Reason_Attempts_ExhaustedInputs */
/** @typedef {{}} Reason_Entitlement_ExceededInputs */
/** @typedef {{}} Reason_GenericInputs */
/** @typedef {{}} Reason_Interrupted_After_SendInputs */
/** @typedef {{}} Reason_Late_Window_ExceededInputs */
/** @typedef {{}} Reason_Media_Processing_TimeoutInputs */
/** @typedef {{}} Reason_Permanent_ErrorInputs */
/** @typedef {{}} Reason_Policy_DeniedInputs */
/** @typedef {{}} Reason_Rate_Limit_Beyond_DeadlineInputs */
/** @typedef {{}} Reason_Refresh_Token_LostInputs */
/** @typedef {{}} Reason_Restore_QuarantineInputs */
/** @typedef {{}} Reason_Thread_IncompleteInputs */
/** @typedef {{}} Reason_Verify_InconclusiveInputs */
/** @typedef {{}} Reason_Verify_Window_ElapsedInputs */
/** @typedef {{}} Reauth_Passkey_BodyInputs */
/** @typedef {{}} Reauth_Passkey_ConfirmInputs */
/** @typedef {{}} Reauth_Passkey_FailedInputs */
/** @typedef {{}} Reauth_Passkey_StaleInputs */
/** @typedef {{}} Reauth_Passkey_Stale_Set_UpInputs */
/** @typedef {{}} Reauth_Passkey_TitleInputs */
/** @typedef {{}} Reauth_Set_UpInputs */
/** @typedef {{}} Reauth_Use_PasskeyInputs */
/** @typedef {{}} Reauth_Use_PasswordInputs */
/** @typedef {{}} Repeat_AfterInputs */
/** @typedef {{}} Repeat_DailyInputs */
/** @typedef {{}} Repeat_EndsInputs */
/** @typedef {{}} Repeat_EveryInputs */
/** @typedef {{}} Repeat_LabelInputs */
/** @typedef {{}} Repeat_MonthlyInputs */
/** @typedef {{}} Repeat_NeverInputs */
/** @typedef {{}} Repeat_OnInputs */
/** @typedef {{}} Repeat_WarningInputs */
/** @typedef {{}} Repeat_WeeklyInputs */
/** @typedef {{}} Reset_ConfirmInputs */
/** @typedef {{}} Reset_Invalid_LinkInputs */
/** @typedef {{}} Reset_MismatchInputs */
/** @typedef {{}} Reset_Missing_TokenInputs */
/** @typedef {{}} Reset_PasswordInputs */
/** @typedef {{}} Reset_SubmitInputs */
/** @typedef {{}} Reset_SubmittingInputs */
/** @typedef {{}} Reset_SubtitleInputs */
/** @typedef {{}} Reset_TitleInputs */
/** @typedef {{ count: NonNullable<unknown> }} Restore_Pause_NoticeInputs */
/** @typedef {{}} Restore_Pause_ReviewInputs */
/** @typedef {{ count: NonNullable<unknown> }} Series_CountInputs */
/** @typedef {{ freq: NonNullable<unknown>, count: NonNullable<unknown>, days: NonNullable<unknown>, day: NonNullable<unknown> }} Series_RuleInputs */
/** @typedef {{ date: NonNullable<unknown> }} Series_UntilInputs */
/** @typedef {{}} Settings_SaveInputs */
/** @typedef {{}} Settings_TitleInputs */
/** @typedef {{}} Standing_KeepInputs */
/** @typedef {{}} Standing_NoticeInputs */
/** @typedef {{}} Standing_RevokeInputs */
/** @typedef {{}} Standing_Revoke_BodyInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Standing_Revoke_NamedInputs */
/** @typedef {{}} Standing_Revoke_ShortInputs */
/** @typedef {{}} Standing_Revoke_TitleInputs */
/** @typedef {{}} Standing_RevokedInputs */
/** @typedef {{ count: NonNullable<unknown> }} Standing_Row_CapInputs */
/** @typedef {{}} Standing_Row_PausedInputs */
/** @typedef {{ date: NonNullable<unknown> }} Standing_Row_UntilInputs */
/** @typedef {{ count: NonNullable<unknown> }} Standing_Row_UsedInputs */
/** @typedef {{}} Tags_AddInputs */
/** @typedef {{ name: NonNullable<unknown> }} Tags_CreateInputs */
/** @typedef {{}} Tags_ExistsInputs */
/** @typedef {{ count: NonNullable<unknown> }} Tags_FullInputs */
/** @typedef {{}} Tags_LabelInputs */
/** @typedef {{}} Tags_LimitInputs */
/** @typedef {{}} Tags_No_MatchInputs */
/** @typedef {{}} Tags_NoneInputs */
/** @typedef {{}} Tags_Out_Of_ScopeInputs */
/** @typedef {{ name: NonNullable<unknown> }} Tags_RemoveInputs */
/** @typedef {{}} Technical_DetailsInputs */
/** @typedef {{}} Theme_DarkInputs */
/** @typedef {{}} Theme_LightInputs */
/** @typedef {{}} Tiktok_Approver_ChoseInputs */
/** @typedef {{}} Tiktok_Approver_PicksInputs */
/** @typedef {{}} Tiktok_BrandedInputs */
/** @typedef {{}} Tiktok_Branded_ConsentInputs */
/** @typedef {{}} Tiktok_Branded_HintInputs */
/** @typedef {{}} Tiktok_Branded_LinkInputs */
/** @typedef {{}} Tiktok_Branded_PrivateInputs */
/** @typedef {{}} Tiktok_CommentInputs */
/** @typedef {{}} Tiktok_DiscloseInputs */
/** @typedef {{}} Tiktok_Disclose_HintInputs */
/** @typedef {{}} Tiktok_Disclose_MissingInputs */
/** @typedef {{}} Tiktok_DuetInputs */
/** @typedef {{}} Tiktok_InteractionsInputs */
/** @typedef {{}} Tiktok_Label_PaidInputs */
/** @typedef {{}} Tiktok_Label_PromotionalInputs */
/** @typedef {{}} Tiktok_Music_ConsentInputs */
/** @typedef {{}} Tiktok_Music_LinkInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Tiktok_Panel_TitleInputs */
/** @typedef {{ nickname: NonNullable<unknown> }} Tiktok_Posting_AsInputs */
/** @typedef {{}} Tiktok_PrivacyInputs */
/** @typedef {{}} Tiktok_Privacy_FollowersInputs */
/** @typedef {{}} Tiktok_Privacy_FriendsInputs */
/** @typedef {{}} Tiktok_Privacy_Only_MeInputs */
/** @typedef {{}} Tiktok_Privacy_PublicInputs */
/** @typedef {{}} Tiktok_Private_Until_AuditInputs */
/** @typedef {{}} Tiktok_ProcessingInputs */
/** @typedef {{}} Tiktok_RetryInputs */
/** @typedef {{}} Tiktok_StitchInputs */
/** @typedef {{}} Tiktok_Turned_OffInputs */
/** @typedef {{}} Tiktok_UnreachableInputs */
/** @typedef {{}} Tiktok_Your_BrandInputs */
/** @typedef {{}} Tiktok_Your_Brand_HintInputs */
/** @typedef {{}} Video_ClearedInputs */
/** @typedef {{}} Warning_DirectionInputs */
/** @typedef {{ count: NonNullable<unknown> }} Warning_HiddenInputs */
/** @typedef {{ text: NonNullable<unknown> }} Warning_Hidden_TextInputs */
/** @typedef {{}} Warning_IncompleteInputs */
/** @typedef {{ host: NonNullable<unknown> }} Warning_Link_CredentialsInputs */
/** @typedef {{ host: NonNullable<unknown> }} Warning_Link_EncodedInputs */
/** @typedef {{ host: NonNullable<unknown> }} Warning_Link_Ip_AddressInputs */
/** @typedef {{ host: NonNullable<unknown> }} Warning_Link_LookalikeInputs */
/** @typedef {{ host: NonNullable<unknown> }} Warning_Link_MalformedInputs */
/** @typedef {{ host: NonNullable<unknown> }} Warning_Link_MaskedInputs */
/** @typedef {{}} Warning_LinksInputs */
/** @typedef {{}} Warning_SettingsInputs */
/** @typedef {{}} Warning_TitleInputs */
/** @typedef {{}} Workspace_LabelInputs */
/** @typedef {{}} Write_RetryInputs */
/** @typedef {{}} Write_Retry_SafeInputs */
import * as __paraglideRegistry from "../registry.js"


export const account_logout = /** @type {(inputs: Account_LogoutInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odhlásiť sa`)
};

export const account_logout_codes = /** @type {(inputs: Account_Logout_CodesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nové záložné kódy ešte nemáte uložené. Najprv si ich uložte a potom sa odhláste.`)
};

export const account_menu = /** @type {(inputs: Account_MenuInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Účet`)
};

export const analytics_as_of = /** @type {(inputs: Analytics_As_OfInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Stav k ${i?.when}`)
};

export const analytics_metric = /** @type {(inputs: Analytics_MetricInputs) => LocalizedString} */ (i) => {
	if (i?.metric === "likes") return /** @type {LocalizedString} */ (`Páči sa mi`);
	if (i?.metric === "reposts") return /** @type {LocalizedString} */ (`Reposty`);
	if (i?.metric === "replies") return /** @type {LocalizedString} */ (`Odpovede`);
	if (i?.metric === "quotes") return /** @type {LocalizedString} */ (`Citácie`);
	if (i?.metric === "comments") return /** @type {LocalizedString} */ (`Komentáre`);
	if (i?.metric === "shares") return /** @type {LocalizedString} */ (`Zdieľania`);
	if (i?.metric === "reactions") return /** @type {LocalizedString} */ (`Reakcie`);
	if (i?.metric === "bookmarks") return /** @type {LocalizedString} */ (`Záložky`);
	if (i?.metric === "views") return /** @type {LocalizedString} */ (`Zobrazenia`);
	if (i?.metric === "reach") return /** @type {LocalizedString} */ (`Dosah`);
	if (i?.metric === "saves") return /** @type {LocalizedString} */ (`Uloženia`);
	if (i?.metric === "link_clicks") return /** @type {LocalizedString} */ (`Kliknutia na odkaz`);
	if (i?.metric === "watch_ms") return /** @type {LocalizedString} */ (`Čas pozerania`);
	if (i?.metric === "avg_watch_ms") return /** @type {LocalizedString} */ (`Priemerný čas pozerania`);
	return /** @type {LocalizedString} */ (`Metrika`)
};

export const analytics_missing = /** @type {(inputs: Analytics_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`—`)
};

export const analytics_not_reported = /** @type {(inputs: Analytics_Not_ReportedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`neuvedené`)
};

export const analytics_title = /** @type {(inputs: Analytics_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Štatistiky`)
};

export const analytics_watch_late = /** @type {(inputs: Analytics_Watch_LateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`YouTube udáva čas pozerania s oneskorením 2 až 3 dní, takže v ňom môžu chýbať najnovšie zobrazenia.`)
};

export const app_name = /** @type {(inputs: App_NameInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut`)
};

export const approval_approve = /** @type {(inputs: Approval_ApproveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schváliť`)
};

export const approval_bound = /** @type {(inputs: Approval_BoundInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Na ${i?.when} (${i?.tz})`)
};

export const approval_changed_after = /** @type {(inputs: Approval_Changed_AfterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok sa po schválení zmenil: požiadajte o schválenie znova.`)
};

export const approval_changes_requested = /** @type {(inputs: Approval_Changes_RequestedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyžiadané úpravy`)
};

export const approval_error_closed = /** @type {(inputs: Approval_Error_ClosedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`O žiadosti už bolo rozhodnuté. Zobrazuje sa aktuálny stav.`)
};

export const approval_error_waiting = /** @type {(inputs: Approval_Error_WaitingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok už čaká na schválenie.`)
};

export const approval_not_approver = /** @type {(inputs: Approval_Not_ApproverInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V tomto pracovnom priestore nemôžete rozhodovať o schváleniach.`)
};

export const approval_note_label = /** @type {(inputs: Approval_Note_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Poznámka pre schvaľovateľov (nepovinné)`)
};

export const approval_outside_schedule = /** @type {(inputs: Approval_Outside_ScheduleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento čas je mimo schváleného rozsahu. Vyberte schválený čas alebo požiadajte o nové schválenie.`)
};

export const approval_progress = /** @type {(inputs: Approval_ProgressInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.approved} z ${i?.count} potrebného schválenia`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.approved} z ${i?.count} potrebných schválení`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.approved} z ${i?.count} potrebného schválenia`);
	return /** @type {LocalizedString} */ (`${i?.approved} z ${i?.count} potrebných schválení`)
};

export const approval_reauth_body = /** @type {(inputs: Approval_Reauth_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Na rozhodnutie o schválení treba každých 12 hodín znova zadať heslo.`)
};

export const approval_reauth_body_code = /** @type {(inputs: Approval_Reauth_Body_CodeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Potvrďte to heslom a kódom z overovacej aplikácie. Záložný kód tu neplatí.`)
};

export const approval_reauth_confirm = /** @type {(inputs: Approval_Reauth_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Potvrdiť`)
};

export const approval_reauth_failed = /** @type {(inputs: Approval_Reauth_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nepodarilo sa. Skontrolujte heslo: po viacerých chybných pokusoch vás odhlásime.`)
};

export const approval_reauth_failed_code = /** @type {(inputs: Approval_Reauth_Failed_CodeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nepodarilo sa. Skontrolujte heslo aj kód: po viacerých chybných pokusoch vás odhlásime.`)
};

export const approval_reauth_title = /** @type {(inputs: Approval_Reauth_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Potvrďte heslo`)
};

export const approval_reject = /** @type {(inputs: Approval_RejectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zamietnuť`)
};

export const approval_request_again = /** @type {(inputs: Approval_Request_AgainInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Znova požiadať o schválenie`)
};

export const approval_request_changes = /** @type {(inputs: Approval_Request_ChangesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyžiadať úpravy`)
};

export const approval_requested_by_key = /** @type {(inputs: Approval_Requested_By_KeyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Žiadosť od API kľúča, ${i?.when}`)
};

export const approval_requested_by_member = /** @type {(inputs: Approval_Requested_By_MemberInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Žiadosť od iného člena, ${i?.when}`)
};

export const approval_requested_by_you = /** @type {(inputs: Approval_Requested_By_YouInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Žiadosť od vás, ${i?.when}`)
};

export const approval_schedule_approved = /** @type {(inputs: Approval_Schedule_ApprovedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Naplánovať podľa schválenia`)
};

export const approval_self = /** @type {(inputs: Approval_SelfInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`O vlastnej žiadosti nemôžete rozhodnúť.`)
};

export const approval_state_approved = /** @type {(inputs: Approval_State_ApprovedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schválené`)
};

export const approval_state_open = /** @type {(inputs: Approval_State_OpenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čaká na schválenie`)
};

export const approval_state_rejected = /** @type {(inputs: Approval_State_RejectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zamietnuté`)
};

export const approval_state_revoked = /** @type {(inputs: Approval_State_RevokedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odvolané`)
};

export const approval_state_voided = /** @type {(inputs: Approval_State_VoidedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Už neplatí`)
};

export const approval_state_withdrawn = /** @type {(inputs: Approval_State_WithdrawnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stiahnuté`)
};

export const approval_title = /** @type {(inputs: Approval_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schválenie`)
};

export const approval_tolerance = /** @type {(inputs: Approval_ToleranceInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`± ${i?.count} minúta`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`± ${i?.count} minúty`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`± ${i?.count} minúty`);
	return /** @type {LocalizedString} */ (`± ${i?.count} minút`)
};

export const approval_void_content = /** @type {(inputs: Approval_Void_ContentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obsah sa po žiadosti zmenil.`)
};

export const approval_void_destinations = /** @type {(inputs: Approval_Void_DestinationsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanály sa po žiadosti zmenili.`)
};

export const approval_void_policy = /** @type {(inputs: Approval_Void_PolicyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pravidlá schvaľovania sa zmenili.`)
};

export const approval_void_post_deleted = /** @type {(inputs: Approval_Void_Post_DeletedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok bol odstránený.`)
};

export const approval_void_schedule = /** @type {(inputs: Approval_Void_ScheduleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čas sa po žiadosti zmenil.`)
};

export const approval_withdraw = /** @type {(inputs: Approval_WithdrawInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stiahnuť žiadosť`)
};

export const best_times_engagements = /** @type {(inputs: Best_Times_EngagementsInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} príspevok, asi ${i?.ratio}-násobok interakcií podobných príspevkov v iných časoch`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} príspevky, asi ${i?.ratio}-násobok interakcií podobných príspevkov v iných časoch`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} príspevku, asi ${i?.ratio}-násobok interakcií podobných príspevkov v iných časoch`);
	return /** @type {LocalizedString} */ (`${i?.count} príspevkov, asi ${i?.ratio}-násobok interakcií podobných príspevkov v iných časoch`)
};

export const best_times_missing = /** @type {(inputs: Best_Times_MissingInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Započítané príspevky: ${i?.posts} z ${i?.needed} potrebných. Príspevok sa počíta 180 dní, keď už má čísla za prvý týždeň.`)
};

export const best_times_none = /** @type {(inputs: Best_Times_NoneInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`V ${i?.count} zmeranom príspevku zatiaľ žiadny čas jasne nevyniká. Treba na to asi tri mesiace príspevkov, často viac ako 100.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`V ${i?.count} zmeraných príspevkoch zatiaľ žiadny čas jasne nevyniká. Treba na to asi tri mesiace príspevkov, často viac ako 100.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`V ${i?.count} zmeraného príspevku zatiaľ žiadny čas jasne nevyniká. Treba na to asi tri mesiace príspevkov, často viac ako 100.`);
	return /** @type {LocalizedString} */ (`V ${i?.count} zmeraných príspevkoch zatiaľ žiadny čas jasne nevyniká. Treba na to asi tri mesiace príspevkov, často viac ako 100.`)
};

export const best_times_title = /** @type {(inputs: Best_Times_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Najlepšie časy na uverejnenie`)
};

export const best_times_views = /** @type {(inputs: Best_Times_ViewsInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} príspevok, asi ${i?.ratio}-násobok zobrazení podobných príspevkov v iných časoch`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} príspevky, asi ${i?.ratio}-násobok zobrazení podobných príspevkov v iných časoch`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} príspevku, asi ${i?.ratio}-násobok zobrazení podobných príspevkov v iných časoch`);
	return /** @type {LocalizedString} */ (`${i?.count} príspevkov, asi ${i?.ratio}-násobok zobrazení podobných príspevkov v iných časoch`)
};

export const brand_filter = /** @type {(inputs: Brand_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Filtrovať podľa značky`)
};

export const brand_filter_all = /** @type {(inputs: Brand_Filter_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Všetky značky`)
};

export const brand_filter_gone = /** @type {(inputs: Brand_Filter_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vybraná značka`)
};

export const brand_none = /** @type {(inputs: Brand_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bez značky`)
};

export const calendar_title = /** @type {(inputs: Calendar_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kalendár`)
};

export const calendar_untitled = /** @type {(inputs: Calendar_UntitledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bez textu`)
};

export const calendar_view_day = /** @type {(inputs: Calendar_View_DayInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Deň`)
};

export const change_wait = /** @type {(inputs: Change_WaitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Chvíľu počkajte, zmena sa ešte ukladá.`)
};

export const channel_status_active = /** @type {(inputs: Channel_Status_ActiveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Aktívny`)
};

export const channel_status_disabled = /** @type {(inputs: Channel_Status_DisabledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vypnutý`)
};

export const channel_status_disconnected = /** @type {(inputs: Channel_Status_DisconnectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odpojený`)
};

export const channel_status_needs_reauth = /** @type {(inputs: Channel_Status_Needs_ReauthInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Treba znova pripojiť`)
};

export const channels_brand_archived = /** @type {(inputs: Channels_Brand_ArchivedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Táto značka je archivovaná. Vyberte inú.`)
};

export const channels_disconnect_discord = /** @type {(inputs: Channels_Disconnect_DiscordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Z kanála na Discorde sa tým odstráni aj webhook Kronautu.`)
};

export const channels_disconnect_discord_bot = /** @type {(inputs: Channels_Disconnect_Discord_BotInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bot Kronautu zostane na serveri Discord, kým ho neodstránite v nastaveniach servera.`)
};

export const channels_disconnect_google = /** @type {(inputs: Channels_Disconnect_GoogleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tým sa zruší aj prístup Kronautu v Google. Ostatné kanály YouTube pripojené cez rovnaký účet Google bude treba pripojiť znova.`)
};

export const channels_disconnect_telegram = /** @type {(inputs: Channels_Disconnect_TelegramInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut na tento kanál len zabudne. Ak nechcete, aby bot ďalej uverejňoval, odoberte ho v Telegrame zo správcov kanála.`)
};

export const channels_empty_title = /** @type {(inputs: Channels_Empty_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zatiaľ žiadne kanály`)
};

export const channels_expires = /** @type {(inputs: Channels_ExpiresInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Prístup vyprší ${i?.date}`)
};

export const close = /** @type {(inputs: CloseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zavrieť`)
};

export const compose_add_to_queue = /** @type {(inputs: Compose_Add_To_QueueInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pridať do frontu`)
};

export const compose_comment_near = /** @type {(inputs: Compose_Comment_NearInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Prvý komentár sa blíži k limitu pre ${i?.channels}.`)
};

export const compose_comment_too_long = /** @type {(inputs: Compose_Comment_Too_LongInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Prvý komentár je pre ${i?.channel} príliš dlhý (${i?.count}/${i?.max})`)
};

export const compose_cover_issue_too_large = /** @type {(inputs: Compose_Cover_Issue_Too_LargeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: titulný obrázok môže mať najviac ${i?.max}.`)
};

export const compose_cover_issue_type = /** @type {(inputs: Compose_Cover_Issue_TypeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: formát titulného obrázka tam neprijmú. Použite JPEG alebo moment z videa.`)
};

export const compose_date = /** @type {(inputs: Compose_DateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Dátum`)
};

export const compose_duplicate_text = /** @type {(inputs: Compose_Duplicate_TextInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kanály ${i?.channels} by uverejnili rovnaký text. Sieť ${i?.network} zakazuje rovnaké príspevky na viacerých účtoch, preto text pre každý kanál obmeňte.`)
};

export const compose_error_conflict = /** @type {(inputs: Compose_Error_ConflictInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok sa medzitým zmenil. Skúste to znova.`)
};

export const compose_error_when_missing = /** @type {(inputs: Compose_Error_When_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyberte dátum a čas.`)
};

export const compose_image_preview = /** @type {(inputs: Compose_Image_PreviewInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Náhľad obrázka ${i?.position}`)
};

export const compose_image_remove = /** @type {(inputs: Compose_Image_RemoveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odstrániť`)
};

export const compose_issue_comment_empty = /** @type {(inputs: Compose_Issue_Comment_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Prvý komentár je prázdny.`)
};

export const compose_issue_on_channel = /** @type {(inputs: Compose_Issue_On_ChannelInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.message}`)
};

export const compose_issue_reply_empty = /** @type {(inputs: Compose_Issue_Reply_EmptyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Odpoveď ${i?.position} je prázdna.`)
};

export const compose_limit_channel = /** @type {(inputs: Compose_Limit_ChannelInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel} (${i?.network})`)
};

export const compose_limit_forbidden = /** @type {(inputs: Compose_Limit_ForbiddenInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Pre ${i?.channel} text nesmie obsahovať ${i?.chars}`)
};

export const compose_limit_near = /** @type {(inputs: Compose_Limit_NearInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Text sa blíži k limitu pre ${i?.channels}.`)
};

export const compose_limit_too_long = /** @type {(inputs: Compose_Limit_Too_LongInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Pre ${i?.channel} je text príliš dlhý (${i?.count}/${i?.max})`)
};

export const compose_limit_too_many_hashtags = /** @type {(inputs: Compose_Limit_Too_Many_HashtagsInputs) => LocalizedString} */ (i) => {
	const maxPlural = __paraglideRegistry.plural("sk", i?.max, {}, true);
	if (maxPlural === "one") return /** @type {LocalizedString} */ (`${i?.channel} povoľuje najviac ${i?.max} hashtag`);
	if (maxPlural === "few") return /** @type {LocalizedString} */ (`${i?.channel} povoľuje najviac ${i?.max} hashtagy`);
	if (maxPlural === "many") return /** @type {LocalizedString} */ (`${i?.channel} povoľuje najviac ${i?.max} hashtagu`);
	return /** @type {LocalizedString} */ (`${i?.channel} povoľuje najviac ${i?.max} hashtagov`)
};

export const compose_limit_too_many_links = /** @type {(inputs: Compose_Limit_Too_Many_LinksInputs) => LocalizedString} */ (i) => {
	const maxPlural = __paraglideRegistry.plural("sk", i?.max, {}, true);
	if (maxPlural === "one") return /** @type {LocalizedString} */ (`${i?.channel} povoľuje najviac ${i?.max} odkaz`);
	if (maxPlural === "few") return /** @type {LocalizedString} */ (`${i?.channel} povoľuje najviac ${i?.max} odkazy`);
	if (maxPlural === "many") return /** @type {LocalizedString} */ (`${i?.channel} povoľuje najviac ${i?.max} odkazu`);
	return /** @type {LocalizedString} */ (`${i?.channel} povoľuje najviac ${i?.max} odkazov`)
};

export const compose_limit_too_many_mentions = /** @type {(inputs: Compose_Limit_Too_Many_MentionsInputs) => LocalizedString} */ (i) => {
	const maxPlural = __paraglideRegistry.plural("sk", i?.max, {}, true);
	if (maxPlural === "one") return /** @type {LocalizedString} */ (`${i?.channel} povoľuje najviac ${i?.max} zmienku`);
	if (maxPlural === "few") return /** @type {LocalizedString} */ (`${i?.channel} povoľuje najviac ${i?.max} zmienky`);
	if (maxPlural === "many") return /** @type {LocalizedString} */ (`${i?.channel} povoľuje najviac ${i?.max} zmienky`);
	return /** @type {LocalizedString} */ (`${i?.channel} povoľuje najviac ${i?.max} zmienok`)
};

export const compose_limit_usage = /** @type {(inputs: Compose_Limit_UsageInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.network} ${i?.count}/${i?.max}`)
};

export const compose_preview_title = /** @type {(inputs: Compose_Preview_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Náhľad`)
};

export const compose_publish_now = /** @type {(inputs: Compose_Publish_NowInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uverejniť hneď`)
};

export const compose_publishing = /** @type {(inputs: Compose_PublishingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uverejňuje sa…`)
};

export const compose_queue_empty = /** @type {(inputs: Compose_Queue_EmptyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kanál ${i?.channel} má prázdny front.`)
};

export const compose_queue_next = /** @type {(inputs: Compose_Queue_NextInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.when} (${i?.tz})`)
};

export const compose_reply_near = /** @type {(inputs: Compose_Reply_NearInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Odpoveď ${i?.position} sa blíži k limitu pre ${i?.channels}.`)
};

export const compose_reply_too_long = /** @type {(inputs: Compose_Reply_Too_LongInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Odpoveď ${i?.position} je pre ${i?.channel} príliš dlhá (${i?.count}/${i?.max})`)
};

export const compose_reply_too_many_links = /** @type {(inputs: Compose_Reply_Too_Many_LinksInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Odpoveď ${i?.position} má viac odkazov, ako ${i?.channel} dovoľuje (${i?.max})`)
};

export const compose_request_approval = /** @type {(inputs: Compose_Request_ApprovalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Požiadať o schválenie`)
};

export const compose_requesting_approval = /** @type {(inputs: Compose_Requesting_ApprovalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odosiela sa žiadosť…`)
};

export const compose_save_draft = /** @type {(inputs: Compose_Save_DraftInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uložiť koncept`)
};

export const compose_saving_draft = /** @type {(inputs: Compose_Saving_DraftInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ukladá sa…`)
};

export const compose_schedule = /** @type {(inputs: Compose_ScheduleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Naplánovať`)
};

export const compose_scheduling = /** @type {(inputs: Compose_SchedulingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Plánuje sa…`)
};

export const compose_time = /** @type {(inputs: Compose_TimeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čas`)
};

export const compose_time_zone = /** @type {(inputs: Compose_Time_ZoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Časové pásmo: ${i?.tz}`)
};

export const compose_video_ai_failed = /** @type {(inputs: Compose_Video_Ai_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Označenie AI sa nepodarilo uložiť.`)
};

export const compose_video_ai_saving = /** @type {(inputs: Compose_Video_Ai_SavingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ukladá sa označenie AI…`)
};

export const compose_video_error = /** @type {(inputs: Compose_Video_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video sa nepodarilo nahrať.`)
};

export const compose_video_issue_aspect = /** @type {(inputs: Compose_Video_Issue_AspectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Pomer strán videa nevyhovuje kanálu ${i?.channel}.`)
};

export const compose_video_issue_frame_rate = /** @type {(inputs: Compose_Video_Issue_Frame_RateInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Snímková frekvencia videa je vyššia, ako dovoľuje ${i?.channel} (${i?.max} fps).`)
};

export const compose_video_issue_kind = /** @type {(inputs: Compose_Video_Issue_KindInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel} pri tomto druhu príspevku video neprijíma.`)
};

export const compose_video_issue_metadata = /** @type {(inputs: Compose_Video_Issue_MetadataInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Pre ${i?.channel} sa nepodarilo zistiť dĺžku ani rozmery videa.`)
};

export const compose_video_issue_mime = /** @type {(inputs: Compose_Video_Issue_MimeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.channel} neprijíma formát tohto videa.`)
};

export const compose_video_issue_resolution = /** @type {(inputs: Compose_Video_Issue_ResolutionInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Rozlíšenie videa je vyššie, ako dovoľuje ${i?.channel}.`)
};

export const compose_video_issue_resolution_low = /** @type {(inputs: Compose_Video_Issue_Resolution_LowInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Rozlíšenie videa je nižšie, ako potrebuje ${i?.channel}.`)
};

export const compose_video_issue_too_large = /** @type {(inputs: Compose_Video_Issue_Too_LargeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Video je väčšie, ako dovoľuje ${i?.channel} (${i?.max}).`)
};

export const compose_video_issue_too_long = /** @type {(inputs: Compose_Video_Issue_Too_LongInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Video je dlhšie, ako dovoľuje ${i?.channel} (${i?.max}).`)
};

export const compose_video_issue_too_short = /** @type {(inputs: Compose_Video_Issue_Too_ShortInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Video je kratšie, ako vyžaduje ${i?.channel} (${i?.min}).`)
};

export const compose_video_issue_total = /** @type {(inputs: Compose_Video_Issue_TotalInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Video a obrázky sú spolu väčšie, ako dovoľuje ${i?.channel} (${i?.max}).`)
};

export const compose_video_preview_card = /** @type {(inputs: Compose_Video_Preview_CardInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Náhľad videa`)
};

export const compose_video_rejected_stream_missing = /** @type {(inputs: Compose_Video_Rejected_Stream_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Súbor neobsahuje obrazovú stopu.`)
};

export const compose_video_rejected_too_large = /** @type {(inputs: Compose_Video_Rejected_Too_LargeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Po prevode by video presiahlo ${i?.max}.`)
};

export const compose_video_rejected_too_long = /** @type {(inputs: Compose_Video_Rejected_Too_LongInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Video je dlhšie ako ${i?.max}.`)
};

export const compose_video_rejected_too_short = /** @type {(inputs: Compose_Video_Rejected_Too_ShortInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Video je kratšie ako ${i?.min}.`)
};

export const compose_video_rejected_unreadable = /** @type {(inputs: Compose_Video_Rejected_UnreadableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video sa nepodarilo prečítať. Skúste ho exportovať znova.`)
};

export const compose_video_wait = /** @type {(inputs: Compose_Video_WaitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Počkajte, kým sa video spracuje.`)
};

export const compose_when_title = /** @type {(inputs: Compose_When_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kedy`)
};

export const compose_x_cost = /** @type {(inputs: Compose_X_CostInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.channel}: 1 príspevok, približne ${i?.cost} v kreditoch X API`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.count} príspevky, približne ${i?.cost} v kreditoch X API`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.count} príspevku, približne ${i?.cost} v kreditoch X API`);
	return /** @type {LocalizedString} */ (`${i?.channel}: ${i?.count} príspevkov, približne ${i?.cost} v kreditoch X API`)
};

export const compose_x_cost_rates = /** @type {(inputs: Compose_X_Cost_RatesInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Ceny X API: ${i?.price} za príspevok, ${i?.linkPrice} za príspevok s odkazom.`)
};

export const cover_by_hand = /** @type {(inputs: Cover_By_HandInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Tento príspevok sa v sieti ${i?.network} uverejní ručne a titulný obrázok sa nastaví tam.`)
};

export const cover_part = /** @type {(inputs: Cover_PartInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Titulný obrázok orezaný na ${i?.ratio}`)
};

export const cover_parts = /** @type {(inputs: Cover_PartsInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Čo z neho ukáže ${i?.network}:`)
};

export const cover_title = /** @type {(inputs: Cover_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Titulný obrázok`)
};

export const cover_unavailable = /** @type {(inputs: Cover_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento obrázok sa nedá zobraziť.`)
};

export const cover_unused = /** @type {(inputs: Cover_UnusedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.network} dostane video bez tohto titulného obrázka.`)
};

export const destination_state_awaiting_manual = /** @type {(inputs: Destination_State_Awaiting_ManualInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čaká, kým ho uverejníte vy`)
};

export const destination_state_blocked = /** @type {(inputs: Destination_State_BlockedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zablokovaný`)
};

export const destination_state_canceled = /** @type {(inputs: Destination_State_CanceledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušený`)
};

export const destination_state_draft = /** @type {(inputs: Destination_State_DraftInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Koncept`)
};

export const destination_state_failed = /** @type {(inputs: Destination_State_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zlyhal`)
};

export const destination_state_part_waiting = /** @type {(inputs: Destination_State_Part_WaitingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uverejnený, ďalšia časť ešte príde`)
};

export const destination_state_published = /** @type {(inputs: Destination_State_PublishedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uverejnený`)
};

export const destination_state_publishing = /** @type {(inputs: Destination_State_PublishingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uverejňuje sa`)
};

export const destination_state_retry_wait = /** @type {(inputs: Destination_State_Retry_WaitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čaká na ďalší pokus`)
};

export const destination_state_scheduled = /** @type {(inputs: Destination_State_ScheduledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Naplánovaný`)
};

export const destination_state_unconfirmed = /** @type {(inputs: Destination_State_UnconfirmedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nepotvrdený`)
};

export const destination_state_verifying = /** @type {(inputs: Destination_State_VerifyingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Overuje sa`)
};

export const dialog_close = /** @type {(inputs: Dialog_CloseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zavrieť`)
};

export const dismiss = /** @type {(inputs: DismissInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zavrieť`)
};

export const duplicate_ack = /** @type {(inputs: Duplicate_AckInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Môže sa uverejniť dvakrát`)
};

export const duplicate_body = /** @type {(inputs: Duplicate_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sieť ho možno už prijala. Ak ho odošlete znova, môže sa uverejniť dvakrát.`)
};

export const duplicate_confirm = /** @type {(inputs: Duplicate_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Napriek tomu odoslať`)
};

export const duplicate_title = /** @type {(inputs: Duplicate_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok už možno je uverejnený`)
};

export const error_approval_required = /** @type {(inputs: Error_Approval_RequiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Najprv je potrebné schválenie.`)
};

export const error_changed = /** @type {(inputs: Error_ChangedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Medzitým sa to zmenilo. Obnovte stránku a skúste to znova.`)
};

export const error_destination_live = /** @type {(inputs: Error_Destination_LiveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Už je to uverejnené alebo sa to práve uverejňuje, preto sa to nedá zmeniť.`)
};

export const error_forbidden = /** @type {(inputs: Error_ForbiddenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Požiadavka bola zablokovaná. Obnovte stránku a skúste to znova.`)
};

export const error_generic = /** @type {(inputs: Error_GenericInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Niečo sa pokazilo. Skúste to znova.`)
};

export const error_in_use = /** @type {(inputs: Error_In_UseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ešte sa to používa, preto sa to nedá odstrániť.`)
};

export const error_invalid_credentials = /** @type {(inputs: Error_Invalid_CredentialsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`E-mail alebo heslo nie je správne.`)
};

export const error_invalid_request = /** @type {(inputs: Error_Invalid_RequestInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skontrolujte vyplnené polia a skúste to znova.`)
};

export const error_limit_reached = /** @type {(inputs: Error_Limit_ReachedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Dosiahli ste limit. Pred pridaním ďalšej položky jednu odstráňte.`)
};

export const error_logout_failed = /** @type {(inputs: Error_Logout_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odhlásenie sa nepodarilo. Skúste to znova.`)
};

export const error_media_cleared = /** @type {(inputs: Error_Media_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Súbor bol po uverejnení vymazaný. Ak ho chcete použiť, nahrajte ho znova.`)
};

export const error_not_editable = /** @type {(inputs: Error_Not_EditableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Už sa to nedá zmeniť.`)
};

export const error_not_found = /** @type {(inputs: Error_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Už neexistuje. Obnovte stránku a uvidíte, čo tam je teraz.`)
};

export const error_rate_limited = /** @type {(inputs: Error_Rate_LimitedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príliš veľa pokusov. Chvíľu počkajte a skúste to znova.`)
};

export const error_too_large = /** @type {(inputs: Error_Too_LargeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Je to príliš veľké.`)
};

export const error_try_again = /** @type {(inputs: Error_Try_AgainInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Neprešlo to. Skúste to znova.`)
};

export const error_unavailable = /** @type {(inputs: Error_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut je momentálne nedostupný. Skúste to o chvíľu.`)
};

export const error_unconfirmed = /** @type {(inputs: Error_UnconfirmedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nepotvrdené. Možno sa to uložilo; skôr než niečo zmeníte, skontrolujte to.`)
};

export const error_unsupported_type = /** @type {(inputs: Error_Unsupported_TypeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento typ súboru nie je podporovaný.`)
};

export const factor_bar_hide = /** @type {(inputs: Factor_Bar_HideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skryť na týždeň`)
};

export const factor_bar_text = /** @type {(inputs: Factor_Bar_TextInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pridajte si druhý krok prihlásenia`)
};

export const group_filter = /** @type {(inputs: Group_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Filtrovať podľa skupiny`)
};

export const group_filter_all = /** @type {(inputs: Group_Filter_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Všetky skupiny`)
};

export const group_filter_gone = /** @type {(inputs: Group_Filter_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vybraná skupina`)
};

export const inbox_badge = /** @type {(inputs: Inbox_BadgeInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} položka čaká na riešenie`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} položky čakajú na riešenie`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} položky čaká na riešenie`);
	return /** @type {LocalizedString} */ (`${i?.count} položiek čaká na riešenie`)
};

export const inbox_badge_overflow = /** @type {(inputs: Inbox_Badge_OverflowInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.count}+`)
};

export const inbox_cancel = /** @type {(inputs: Inbox_CancelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušiť`)
};

export const inbox_confirm_back = /** @type {(inputs: Inbox_Confirm_BackInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Teraz nie`)
};

export const inbox_load_failed = /** @type {(inputs: Inbox_Load_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zoznam sa nepodarilo načítať. Skúste to znova.`)
};

export const issue_alt_text_required = /** @type {(inputs: Issue_Alt_Text_RequiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Táto sieť vyžaduje alternatívny text pri každom obrázku.`)
};

export const issue_alt_text_too_long = /** @type {(inputs: Issue_Alt_Text_Too_LongInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Alternatívny text je pre túto sieť príliš dlhý.`)
};

export const issue_aspect_out_of_range = /** @type {(inputs: Issue_Aspect_Out_Of_RangeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pomer strán obrázka táto sieť nepovoľuje.`)
};

export const issue_board_gone = /** @type {(inputs: Issue_Board_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Táto nástenka na Pintereste už neexistuje alebo na ňu Kronaut nemôže uverejňovať. Znova pripojte kanál, aby sa obnovil zoznam násteniek, a vyberte inú nástenku.`)
};

export const issue_business_account_required = /** @type {(inputs: Issue_Business_Account_RequiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pinterest dovoľuje Kronautu uverejňovať len za firemné účty. Prepnite tento účet na Pintereste na firemný a potom ho znova pripojte.`)
};

export const issue_cover_after_the_end = /** @type {(inputs: Issue_Cover_After_The_EndInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Moment pre titulný obrázok je až za koncom videa. Vyberte iný.`)
};

export const issue_cover_too_large = /** @type {(inputs: Issue_Cover_Too_LargeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Súbor titulného obrázka je pre túto sieť priveľký.`)
};

export const issue_cover_too_many_moments = /** @type {(inputs: Issue_Cover_Too_Many_MomentsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Naraz ste vybrali priveľa rôznych momentov na titulné obrázky.`)
};

export const issue_cover_too_slow = /** @type {(inputs: Issue_Cover_Too_SlowInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vybrať titulný obrázok z videa trvalo príliš dlho. Vyberte iný moment alebo nahrajte obrázok.`)
};

export const issue_cover_type_unsupported = /** @type {(inputs: Issue_Cover_Type_UnsupportedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Táto sieť neprijíma formát titulného obrázka.`)
};

export const issue_cover_unreadable = /** @type {(inputs: Issue_Cover_UnreadableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento moment sa z videa nepodarilo vybrať. Vyberte iný alebo nahrajte obrázok.`)
};

export const issue_credits_depleted = /** @type {(inputs: Issue_Credits_DepletedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vašej aplikácii X došli kredity API, takže Kronaut nemôže uverejňovať na žiadny kanál X. Dokúpte kredity v konzole pre vývojárov X a potom príspevok odošlite znova.`)
};

export const issue_delay_needs_automatic = /** @type {(inputs: Issue_Delay_Needs_AutomaticInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok, ktorý uverejňujete ručne, nemôže mať odpoveď ani prvý komentár s oneskorením.`)
};

export const issue_delay_not_allowed = /** @type {(inputs: Issue_Delay_Not_AllowedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hlavný príspevok nemôže mať oneskorenie.`)
};

export const issue_delays_too_long = /** @type {(inputs: Issue_Delays_Too_LongInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Oneskorenia odpovedí a prvého komentára majú spolu viac ako 24 hodín.`)
};

export const issue_duration_too_long = /** @type {(inputs: Issue_Duration_Too_LongInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video je pre túto sieť príliš dlhé.`)
};

export const issue_duration_too_short = /** @type {(inputs: Issue_Duration_Too_ShortInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video je pre túto sieť príliš krátke.`)
};

export const issue_file_too_large = /** @type {(inputs: Issue_File_Too_LargeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Súbor obrázka je príliš veľký.`)
};

export const issue_forbidden_characters = /** @type {(inputs: Issue_Forbidden_CharactersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text obsahuje znaky, ktoré táto sieť nepovoľuje.`)
};

export const issue_forum_channel_unsupported = /** @type {(inputs: Issue_Forum_Channel_UnsupportedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut nevie uverejňovať vo fórach ani v mediálnych kanáloch Discordu. Pripojte textový kanál.`)
};

export const issue_frame_rate_too_high = /** @type {(inputs: Issue_Frame_Rate_Too_HighInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Snímková frekvencia videa je pre túto sieť príliš vysoká.`)
};

export const issue_generic = /** @type {(inputs: Issue_GenericInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Niečo sa pokazilo. Viac prezradia technické podrobnosti.`)
};

export const issue_image_sides_too_long = /** @type {(inputs: Issue_Image_Sides_Too_LongInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obrázok má pre túto sieť príliš veľké rozmery. Zmenšite ho.`)
};

export const issue_image_too_narrow = /** @type {(inputs: Issue_Image_Too_NarrowInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obrázok je pre túto sieť príliš úzky.`)
};

export const issue_image_too_wide = /** @type {(inputs: Issue_Image_Too_WideInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obrázok je pre túto sieť príliš široký.`)
};

export const issue_in_past = /** @type {(inputs: Issue_In_PastInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zvolený čas už uplynul. Vyberte neskorší.`)
};

export const issue_invalid_item_roles = /** @type {(inputs: Issue_Invalid_Item_RolesInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Časti príspevku sú v poradí, ktoré sa nedá zverejniť.`)
};

export const issue_invalid_repeat = /** @type {(inputs: Issue_Invalid_RepeatInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Toto nastavenie opakovania nie je podporované.`)
};

export const issue_invalid_time_zone = /** @type {(inputs: Issue_Invalid_Time_ZoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Časové pásmo sa nepodarilo rozpoznať.`)
};

export const issue_item_empty = /** @type {(inputs: Issue_Item_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Časť príspevku je prázdna. Niečo do nej napíšte alebo ju odstráňte.`)
};

export const issue_media_cleared = /** @type {(inputs: Issue_Media_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video bolo po uverejnení vymazané. Ak chcete príspevok uverejniť, pridajte ho znova.`)
};

export const issue_media_kind_unsupported = /** @type {(inputs: Issue_Media_Kind_UnsupportedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento typ príspevku neprijíma tento druh súboru.`)
};

export const issue_media_metadata_missing = /** @type {(inputs: Issue_Media_Metadata_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Rozmery alebo dĺžku súboru sa nepodarilo zistiť. Nahrajte ho znova.`)
};

export const issue_media_not_allowed = /** @type {(inputs: Issue_Media_Not_AllowedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento typ príspevku nemôže obsahovať obrázky.`)
};

export const issue_media_repeated = /** @type {(inputs: Issue_Media_RepeatedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ten istý súbor je v príspevku viackrát. Táto sieť prijme každý súbor len raz.`)
};

export const issue_media_total_too_large = /** @type {(inputs: Issue_Media_Total_Too_LargeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Súbory sú pre túto sieť spolu príliš veľké.`)
};

export const issue_mime_unsupported = /** @type {(inputs: Issue_Mime_UnsupportedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Táto sieť neprijíma tento formát obrázka.`)
};

export const issue_missing_access = /** @type {(inputs: Issue_Missing_AccessInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bot Kronautu tento kanál Discordu nevidí. Udeľte mu tam oprávnenie View Channel alebo kanál pripojte znova.`)
};

export const issue_missing_permissions = /** @type {(inputs: Issue_Missing_PermissionsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Botovi Kronautu v tomto kanáli Discordu chýba oprávnenie. Udeľte mu tam View Channel, Send Messages a Attach Files a skúste to znova.`)
};

export const issue_mixed_media_unsupported = /** @type {(inputs: Issue_Mixed_Media_UnsupportedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Táto sieť nedovoľuje obrázky a video v jednom príspevku.`)
};

export const issue_no_items = /** @type {(inputs: Issue_No_ItemsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok nemá žiadny obsah.`)
};

export const issue_not_ready = /** @type {(inputs: Issue_Not_ReadyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obrázok sa ešte spracúva. Skúste to o chvíľu.`)
};

export const issue_post_type_unavailable = /** @type {(inputs: Issue_Post_Type_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento typ príspevku nie je pre kanál dostupný.`)
};

export const issue_provider_unavailable = /** @type {(inputs: Issue_Provider_UnavailableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Táto sieť nie je na tomto serveri momentálne dostupná.`)
};

export const issue_queue_empty = /** @type {(inputs: Issue_Queue_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Front kanála je prázdny.`)
};

export const issue_queue_full = /** @type {(inputs: Issue_Queue_FullInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`V najbližších 8 týždňoch nie je vo fronte voľný termín.`)
};

export const issue_repeat_blocked = /** @type {(inputs: Issue_Repeat_BlockedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sieť tohto kanála nepovoľuje uverejniť ten istý príspevok znova, preto ho nemožno opakovať.`)
};

export const issue_repeat_manual_only = /** @type {(inputs: Issue_Repeat_Manual_OnlyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Na tomto kanáli musí každý príspevok vybrať človek, preto ho nemožno opakovať.`)
};

export const issue_resolution_too_high = /** @type {(inputs: Issue_Resolution_Too_HighInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Rozlíšenie videa je pre túto sieť príliš vysoké.`)
};

export const issue_resolution_too_low = /** @type {(inputs: Issue_Resolution_Too_LowInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Rozlíšenie videa je pre túto sieť príliš nízke.`)
};

export const issue_rest_too_late = /** @type {(inputs: Issue_Rest_Too_LateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Schválenie platí pre zvyšok len 7 dní od uverejnenia príspevku. Zrušte zvyšok a napíšte ho ručne.`)
};

export const issue_setting_required = /** @type {(inputs: Issue_Setting_RequiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Chýba povinné nastavenie pre túto sieť.`)
};

export const issue_tag_unknown = /** @type {(inputs: Issue_Tag_UnknownInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento štítok už neexistuje. Odstráňte ho a uložte znova.`)
};

export const issue_text_too_long = /** @type {(inputs: Issue_Text_Too_LongInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text je pre túto sieť príliš dlhý.`)
};

export const issue_too_few_media = /** @type {(inputs: Issue_Too_Few_MediaInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento typ príspevku potrebuje v tejto sieti viac obrázkov.`)
};

export const issue_too_large = /** @type {(inputs: Issue_Too_LargeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok je príliš veľký.`)
};

export const issue_too_many_hashtags = /** @type {(inputs: Issue_Too_Many_HashtagsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text má na túto sieť priveľa hashtagov.`)
};

export const issue_too_many_links = /** @type {(inputs: Issue_Too_Many_LinksInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text má na túto sieť priveľa odkazov.`)
};

export const issue_too_many_media = /** @type {(inputs: Issue_Too_Many_MediaInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Na túto sieť je obrázkov priveľa.`)
};

export const issue_too_many_mentions = /** @type {(inputs: Issue_Too_Many_MentionsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Text má na túto sieť priveľa zmienok.`)
};

export const issue_too_many_videos = /** @type {(inputs: Issue_Too_Many_VideosInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Na túto sieť je videí priveľa.`)
};

export const issue_unknown_post_type = /** @type {(inputs: Issue_Unknown_Post_TypeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento typ príspevku sieť nepozná.`)
};

export const loading = /** @type {(inputs: LoadingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Načítava sa…`)
};

export const locale_cs = /** @type {(inputs: Locale_CsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čeština`)
};

export const locale_en = /** @type {(inputs: Locale_EnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`English`)
};

export const locale_label = /** @type {(inputs: Locale_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jazyk`)
};

export const locale_save_failed = /** @type {(inputs: Locale_Save_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Jazyk sa neuložil. Skúste to znova.`)
};

export const locale_sk = /** @type {(inputs: Locale_SkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Slovenčina`)
};

export const login_changes_unsure = /** @type {(inputs: Login_Changes_UnsureInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Počas zmeny hesla a druhého kroku ste boli odhlásení, takže obe zmeny už možno platia. Prihláste sa novým heslom, a ak to nepôjde, starým. Potom sa pozrite do nastavení v časti Účet. Ak tam máte druhý krok nastavený, vytvorte si nové záložné kódy, lebo tie staré už nemusia fungovať.`)
};

export const login_code_app_hint = /** @type {(inputs: Login_Code_App_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Otvorte overovaciu aplikáciu a zadajte 6-miestny kód pre Kronaut.`)
};

export const login_code_app_off = /** @type {(inputs: Login_Code_App_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kódy z overovacej aplikácie sú po mnohých chybných pokusoch vypnuté. Znova ich zapnete prihlásením so záložným kódom.`)
};

export const login_code_app_off_session = /** @type {(inputs: Login_Code_App_Off_SessionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kódy z overovacej aplikácie sú po mnohých chybných pokusoch vypnuté. Odhláste sa a prihláste sa so záložným kódom, tým ich znova zapnete.`)
};

export const login_code_back = /** @type {(inputs: Login_Code_BackInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Späť na heslo`)
};

export const login_code_expired = /** @type {(inputs: Login_Code_ExpiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čas na prihlásenie vypršal. Zadajte heslo znova.`)
};

export const login_code_incorrect = /** @type {(inputs: Login_Code_IncorrectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento kód nesedí. Zadajte ten, ktorý aplikácia ukazuje teraz.`)
};

export const login_code_label = /** @type {(inputs: Login_Code_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kód z overovacej aplikácie`)
};

export const login_code_none = /** @type {(inputs: Login_Code_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kódom sa teraz prihlásiť nedá. Požiadajte o pomoc toho, kto tento Kronaut prevádzkuje.`)
};

export const login_code_passkey_only = /** @type {(inputs: Login_Code_Passkey_OnlyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kódom sa do tohto účtu teraz prihlásiť nedá. Použite prístupový kľúč.`)
};

export const login_code_recovery_hint = /** @type {(inputs: Login_Code_Recovery_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zadajte jeden zo záložných kódov, ktoré ste si uložili. Každý platí len raz.`)
};

export const login_code_recovery_incorrect = /** @type {(inputs: Login_Code_Recovery_IncorrectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento záložný kód nesedí. Skontrolujte ho alebo použite iný.`)
};

export const login_code_recovery_label = /** @type {(inputs: Login_Code_Recovery_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Záložný kód`)
};

export const login_code_title = /** @type {(inputs: Login_Code_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zadajte kód`)
};

export const login_code_use_app = /** @type {(inputs: Login_Code_Use_AppInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Použiť overovaciu aplikáciu`)
};

export const login_code_use_recovery = /** @type {(inputs: Login_Code_Use_RecoveryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Použiť záložný kód`)
};

export const login_email = /** @type {(inputs: Login_EmailInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`E-mail`)
};

export const login_factor_unsure = /** @type {(inputs: Login_Factor_UnsureInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Počas zmeny druhého kroku ste boli odhlásení, takže zmena už možno platí. Prihláste sa znova a pozrite sa do nastavení v časti Účet. Ak tam máte druhý krok nastavený, vytvorte si nové záložné kódy, lebo tie staré už nemusia fungovať.`)
};

export const login_new_here = /** @type {(inputs: Login_New_HereInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ste tu prvýkrát? Nastavte si účet`)
};

export const login_or = /** @type {(inputs: Login_OrInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`alebo`)
};

export const login_passkey = /** @type {(inputs: Login_PasskeyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Prihlásiť sa prístupovým kľúčom`)
};

export const login_passkey_failed = /** @type {(inputs: Login_Passkey_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Prístupový kľúč nezabral. Skúste to znova alebo sa prihláste inak.`)
};

export const login_password = /** @type {(inputs: Login_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Heslo`)
};

export const login_password_set = /** @type {(inputs: Login_Password_SetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Heslo je nastavené. Teraz sa ním môžete prihlásiť.`)
};

export const login_password_unsure = /** @type {(inputs: Login_Password_UnsureInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Počas ukladania nového hesla ste boli odhlásení, takže nové heslo už možno platí. Prihláste sa novým heslom. Ak to nepôjde, použite staré.`)
};

export const login_session_expired = /** @type {(inputs: Login_Session_ExpiredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Platnosť prihlásenia vypršala. Prihláste sa znova.`)
};

export const login_submit = /** @type {(inputs: Login_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Prihlásiť sa`)
};

export const login_submitting = /** @type {(inputs: Login_SubmittingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Prihlasujeme vás…`)
};

export const login_subtitle = /** @type {(inputs: Login_SubtitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Plánujte a zverejňujte príspevky z jedného miesta.`)
};

export const login_title = /** @type {(inputs: Login_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Prihlásenie`)
};

export const media_download = /** @type {(inputs: Media_DownloadInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stiahnuť`)
};

export const media_download_failed = /** @type {(inputs: Media_Download_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Súbor sa nepodarilo stiahnuť. Skúste to znova.`)
};

export const media_download_slow = /** @type {(inputs: Media_Download_SlowInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Trvá to dlhšie ako zvyčajne. Sťahovanie sa spustí samo.`)
};

export const nav_channels = /** @type {(inputs: Nav_ChannelsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanály`)
};

export const nav_inbox = /** @type {(inputs: Nav_InboxInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Na riešenie`)
};

export const nav_label = /** @type {(inputs: Nav_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hlavná navigácia`)
};

export const nav_media = /** @type {(inputs: Nav_MediaInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Médiá`)
};

export const no_workspace_account = /** @type {(inputs: No_Workspace_AccountInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastavenia účtu`)
};

export const no_workspace_body = /** @type {(inputs: No_Workspace_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nie ste členom žiadneho otvoreného priestoru. Ak vlastníte priestor zatvorený za posledných 7 dní, jeho odstránenie môžete zrušiť v nastaveniach účtu.`)
};

export const no_workspace_title = /** @type {(inputs: No_Workspace_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nemáte otvorený pracovný priestor`)
};

export const not_found_back = /** @type {(inputs: Not_Found_BackInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Prejsť na úvodnú stránku`)
};

export const not_found_title = /** @type {(inputs: Not_Found_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stránka sa nenašla`)
};

export const notification_approval_requested = /** @type {(inputs: Notification_Approval_RequestedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok čaká na vaše schválenie`)
};

export const notification_approved = /** @type {(inputs: Notification_ApprovedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Váš príspevok bol schválený`)
};

export const notification_awaiting_manual = /** @type {(inputs: Notification_Awaiting_ManualInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Príspevok čaká, kým ho uverejníte v kanáli ${i?.account}`)
};

export const notification_expiring = /** @type {(inputs: Notification_ExpiringInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kanál ${i?.account} bude čoskoro potrebné znova pripojiť`)
};

export const notification_failed = /** @type {(inputs: Notification_FailedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Príspevok sa nepodarilo uverejniť v kanáli ${i?.account}`)
};

export const notification_generic = /** @type {(inputs: Notification_GenericInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Niečo si vyžaduje vašu pozornosť`)
};

export const notification_needs_reauth = /** @type {(inputs: Notification_Needs_ReauthInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kanál ${i?.account} treba znova pripojiť`)
};

export const notification_rejected = /** @type {(inputs: Notification_RejectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Váš príspevok bol zamietnutý`)
};

export const notification_rest_stopped = /** @type {(inputs: Notification_Rest_StoppedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Príspevok v kanáli ${i?.account} je uverejnený, no odosielanie jeho ďalších odpovedí alebo komentára sa zastavilo`)
};

export const notification_review_approved = /** @type {(inputs: Notification_Review_ApprovedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Recenzent schválil príspevok pre kanál ${i?.account}`)
};

export const notification_review_changes_requested = /** @type {(inputs: Notification_Review_Changes_RequestedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Recenzent žiada úpravy príspevku pre kanál ${i?.account}`)
};

export const notification_review_commented = /** @type {(inputs: Notification_Review_CommentedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Recenzent pridal komentár k príspevku pre kanál ${i?.account}`)
};

export const notification_review_rejected = /** @type {(inputs: Notification_Review_RejectedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Recenzent zamietol príspevok pre kanál ${i?.account}`)
};

export const notification_standing_agent_ended = /** @type {(inputs: Notification_Standing_Agent_EndedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Pripojenie aplikácie s trvalým schválením pre kanál ${i?.account} sa skončilo, takže jej príspevky tam znova potrebujú schválenie`)
};

export const notification_standing_revoked = /** @type {(inputs: Notification_Standing_RevokedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Trvalé schválenie pre kanál ${i?.account} bolo zrušené`)
};

export const notification_standing_used = /** @type {(inputs: Notification_Standing_UsedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Agent naplánoval príspevok do kanála ${i?.account} na základe vášho trvalého schválenia`)
};

export const notification_standing_voided = /** @type {(inputs: Notification_Standing_VoidedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Príspevok pre kanál ${i?.account} stratil trvalé schválenie a nevyjde, kým ho niekto znova nenaplánuje`)
};

export const notification_unconfirmed = /** @type {(inputs: Notification_UnconfirmedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Nie je isté, či sa príspevok uverejnil v kanáli ${i?.account}`)
};

export const notifications_button = /** @type {(inputs: Notifications_ButtonInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Upozornenia, ${i?.count} neprečítané`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Upozornenia, ${i?.count} neprečítané`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Upozornenia, ${i?.count} neprečítaného`);
	return /** @type {LocalizedString} */ (`Upozornenia, ${i?.count} neprečítaných`)
};

export const notifications_empty = /** @type {(inputs: Notifications_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Všetko máte vybavené`)
};

export const notifications_mark_all = /** @type {(inputs: Notifications_Mark_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Označiť všetky ako prečítané`)
};

export const notifications_mark_failed = /** @type {(inputs: Notifications_Mark_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Upozornenia sa nepodarilo označiť ako prečítané. Skúste to znova.`)
};

export const notifications_older = /** @type {(inputs: Notifications_OlderInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Staršie neprečítané upozornenia nájdete v sekcii Na riešenie.`)
};

export const notifications_title = /** @type {(inputs: Notifications_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Upozornenia`)
};

export const notifications_unread = /** @type {(inputs: Notifications_UnreadInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Neprečítané`)
};

export const page_failed = /** @type {(inputs: Page_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stránku sa nepodarilo načítať.`)
};

export const page_reload = /** @type {(inputs: Page_ReloadInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Načítať znova`)
};

export const password_min_length = /** @type {(inputs: Password_Min_LengthInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Heslo musí mať aspoň ${i?.count} znak.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Heslo musí mať aspoň ${i?.count} znaky.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Heslo musí mať aspoň ${i?.count} znaku.`);
	return /** @type {LocalizedString} */ (`Heslo musí mať aspoň ${i?.count} znakov.`)
};

export const password_too_long = /** @type {(inputs: Password_Too_LongInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Heslo je príliš dlhé.`)
};

export const password_unchanged = /** @type {(inputs: Password_UnchangedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Toto je vaše súčasné heslo. Zvoľte si iné.`)
};

export const post_action_delete = /** @type {(inputs: Post_Action_DeleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odstrániť`)
};

export const post_action_duplicate = /** @type {(inputs: Post_Action_DuplicateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Duplikovať`)
};

export const post_action_edit = /** @type {(inputs: Post_Action_EditInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Upraviť`)
};

export const post_action_stats = /** @type {(inputs: Post_Action_StatsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Štatistiky`)
};

export const post_delete_body = /** @type {(inputs: Post_Delete_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zmizne z kalendára aj zo všetkých zoznamov a nedá sa obnoviť. Jeho dáta sa po 30 dňoch natrvalo zmažú. Naplánované kanály sa zrušia.`)
};

export const post_delete_confirm = /** @type {(inputs: Post_Delete_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odstrániť príspevok`)
};

export const post_delete_forbidden = /** @type {(inputs: Post_Delete_ForbiddenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaša rola nemôže zrušiť čakajúce kanály tohto príspevku, preto ho nemôžete odstrániť. Požiadajte editora alebo administrátora.`)
};

export const post_delete_keep = /** @type {(inputs: Post_Delete_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ponechať`)
};

export const post_delete_live = /** @type {(inputs: Post_Delete_LiveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok sa práve uverejňuje alebo ešte má odoslať ďalšie časti. Skúste to znova, keď sa dokončí, alebo najprv zrušte zvyšok.`)
};

export const post_delete_published = /** @type {(inputs: Post_Delete_PublishedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Na sieti zostáva uverejnený (${i?.count} kanál). Odstránením zmizne iba z Kronautu, nie zo siete.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Na sieti zostáva uverejnený (${i?.count} kanály). Odstránením zmizne iba z Kronautu, nie zo siete.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Na sieti zostáva uverejnený (${i?.count} kanála). Odstránením zmizne iba z Kronautu, nie zo siete.`);
	return /** @type {LocalizedString} */ (`Na sieti zostáva uverejnený (${i?.count} kanálov). Odstránením zmizne iba z Kronautu, nie zo siete.`)
};

export const post_delete_title = /** @type {(inputs: Post_Delete_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odstrániť tento príspevok?`)
};

export const post_delete_unconfirmed = /** @type {(inputs: Post_Delete_UnconfirmedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Na sieti už môže byť uverejnený (${i?.count} kanál), Kronaut to nevedel overiť. Odstránenie ho zo siete nezmaže.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Na sieti už môže byť uverejnený (${i?.count} kanály), Kronaut to nevedel overiť. Odstránenie ho zo siete nezmaže.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Na sieti už môže byť uverejnený (${i?.count} kanála), Kronaut to nevedel overiť. Odstránenie ho zo siete nezmaže.`);
	return /** @type {LocalizedString} */ (`Na sieti už môže byť uverejnený (${i?.count} kanálov), Kronaut to nevedel overiť. Odstránenie ho zo siete nezmaže.`)
};

export const post_deleted = /** @type {(inputs: Post_DeletedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok je odstránený.`)
};

export const post_destinations_title = /** @type {(inputs: Post_Destinations_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanály`)
};

export const post_discard_body = /** @type {(inputs: Post_Discard_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`To, čo ste doteraz napísali, sa neuloží.`)
};

export const post_discard_confirm = /** @type {(inputs: Post_Discard_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zahodiť`)
};

export const post_discard_keep = /** @type {(inputs: Post_Discard_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pokračovať v úpravách`)
};

export const post_discard_title = /** @type {(inputs: Post_Discard_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zahodiť tento príspevok?`)
};

export const post_edit_title = /** @type {(inputs: Post_Edit_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Úprava príspevku`)
};

export const post_images = /** @type {(inputs: Post_ImagesInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.count} obrázok`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`${i?.count} obrázky`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`${i?.count} obrázka`);
	return /** @type {LocalizedString} */ (`${i?.count} obrázkov`)
};

export const post_new_title = /** @type {(inputs: Post_New_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nový príspevok`)
};

export const post_not_found = /** @type {(inputs: Post_Not_FoundInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok sa nepodarilo načítať.`)
};

export const post_preview_empty = /** @type {(inputs: Post_Preview_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pre tieto kanály náhľad nie je k dispozícii.`)
};

export const post_preview_title = /** @type {(inputs: Post_Preview_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Náhľad príspevku`)
};

export const post_scheduled_at = /** @type {(inputs: Post_Scheduled_AtInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Termín: ${i?.when}`)
};

export const post_short_link_failed = /** @type {(inputs: Post_Short_Link_FailedInputs) => LocalizedString} */ (i) => {
	if (i?.kind === "unauthorized") return /** @type {LocalizedString} */ (`Odkaz sa neskrátil: skracovač odmietol kľúč API.`);
	if (i?.kind === "refused") return /** @type {LocalizedString} */ (`Odkaz sa neskrátil: skracovač ho odmietol.`);
	if (i?.kind === "rate_limited") return /** @type {LocalizedString} */ (`Odkaz sa neskrátil: skracovač dostal priveľa požiadaviek.`);
	if (i?.kind === "unavailable") return /** @type {LocalizedString} */ (`Odkaz sa neskrátil: skracovač nebol dostupný.`);
	if (i?.kind === "timed_out") return /** @type {LocalizedString} */ (`Odkaz sa neskrátil: skracovač neodpovedal včas.`);
	if (i?.kind === "url_blocked") return /** @type {LocalizedString} */ (`Odkaz sa neskrátil: adresa skracovača nie je povolená.`);
	if (i?.kind === "conflict") return /** @type {LocalizedString} */ (`Odkaz sa neskrátil: skracovač už má pod týmto označením iný odkaz.`);
	if (i?.kind === "invalid_response") return /** @type {LocalizedString} */ (`Odkaz sa neskrátil: odpovedi skracovača sa nedalo porozumieť.`);
	return /** @type {LocalizedString} */ (`Odkaz sa neskrátil.`)
};

export const post_short_link_pending = /** @type {(inputs: Post_Short_Link_PendingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skráti sa pri uverejnení`)
};

export const post_short_links_title = /** @type {(inputs: Post_Short_Links_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skrátené odkazy`)
};

export const post_summary_canceled = /** @type {(inputs: Post_Summary_CanceledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušený`)
};

export const post_summary_completed_all = /** @type {(inputs: Post_Summary_Completed_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uverejnený`)
};

export const post_summary_completed_failed = /** @type {(inputs: Post_Summary_Completed_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Neuverejnený`)
};

export const post_summary_completed_partial = /** @type {(inputs: Post_Summary_Completed_PartialInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čiastočne uverejnený`)
};

export const post_summary_draft = /** @type {(inputs: Post_Summary_DraftInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Koncept`)
};

export const post_summary_in_progress = /** @type {(inputs: Post_Summary_In_ProgressInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uverejňuje sa`)
};

export const post_summary_in_review = /** @type {(inputs: Post_Summary_In_ReviewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Čaká na schválenie`)
};

export const post_summary_needs_action = /** @type {(inputs: Post_Summary_Needs_ActionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyžaduje zásah`)
};

export const post_summary_scheduled = /** @type {(inputs: Post_Summary_ScheduledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Naplánovaný`)
};

export const post_title = /** @type {(inputs: Post_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Príspevok`)
};

export const post_view = /** @type {(inputs: Post_ViewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zobraziť príspevok`)
};

export const post_view_on = /** @type {(inputs: Post_View_OnInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Zobraziť na sieti ${i?.network}`)
};

export const provider_bluesky = /** @type {(inputs: Provider_BlueskyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bluesky`)
};

export const provider_discord = /** @type {(inputs: Provider_DiscordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Discord`)
};

export const provider_discord_bot = /** @type {(inputs: Provider_Discord_BotInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Discord (bot)`)
};

export const provider_facebook = /** @type {(inputs: Provider_FacebookInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Facebook`)
};

export const provider_instagram = /** @type {(inputs: Provider_InstagramInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Instagram`)
};

export const provider_linkedin = /** @type {(inputs: Provider_LinkedinInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`LinkedIn`)
};

export const provider_mastodon = /** @type {(inputs: Provider_MastodonInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Mastodon`)
};

export const provider_pinterest = /** @type {(inputs: Provider_PinterestInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pinterest`)
};

export const provider_telegram = /** @type {(inputs: Provider_TelegramInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Telegram`)
};

export const provider_threads = /** @type {(inputs: Provider_ThreadsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Threads`)
};

export const provider_tiktok = /** @type {(inputs: Provider_TiktokInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`TikTok`)
};

export const provider_x_com = /** @type {(inputs: Provider_X_ComInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`X`)
};

export const provider_youtube = /** @type {(inputs: Provider_YoutubeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`YouTube`)
};

export const queue_zone = /** @type {(inputs: Queue_ZoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Časové pásmo`)
};

export const reason_account_disabled = /** @type {(inputs: Reason_Account_DisabledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanál je vypnutý.`)
};

export const reason_account_disconnected = /** @type {(inputs: Reason_Account_DisconnectedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanál je odpojený.`)
};

export const reason_account_needs_reauth = /** @type {(inputs: Reason_Account_Needs_ReauthInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kanál treba znova pripojiť.`)
};

export const reason_account_out_of_scope = /** @type {(inputs: Reason_Account_Out_Of_ScopeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K tomuto kanálu už nemáte prístup.`)
};

export const reason_ambiguous_response = /** @type {(inputs: Reason_Ambiguous_ResponseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odpoveď siete bola nejasná. Príspevok už možno je uverejnený.`)
};

export const reason_app_credentials_invalid = /** @type {(inputs: Reason_App_Credentials_InvalidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Táto sieť nie je na tomto serveri správne nastavená. Obráťte sa na správcu servera.`)
};

export const reason_async_give_up = /** @type {(inputs: Reason_Async_Give_UpInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sieť uverejňovanie nedokončila.`)
};

export const reason_attempts_exhausted = /** @type {(inputs: Reason_Attempts_ExhaustedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nevyšlo to ani po niekoľkých pokusoch.`)
};

export const reason_entitlement_exceeded = /** @type {(inputs: Reason_Entitlement_ExceededInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Dosiahli ste limit svojho plánu.`)
};

export const reason_generic = /** @type {(inputs: Reason_GenericInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vyžaduje si to vašu pozornosť.`)
};

export const reason_interrupted_after_send = /** @type {(inputs: Reason_Interrupted_After_SendInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odosielanie sa prerušilo, keď už príspevok odišiel. Možno je uverejnený.`)
};

export const reason_late_window_exceeded = /** @type {(inputs: Reason_Late_Window_ExceededInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Na odoslanie už bolo neskoro.`)
};

export const reason_media_processing_timeout = /** @type {(inputs: Reason_Media_Processing_TimeoutInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sieť spracúvala obrázky príliš dlho.`)
};

export const reason_permanent_error = /** @type {(inputs: Reason_Permanent_ErrorInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sieť príspevok odmietla.`)
};

export const reason_policy_denied = /** @type {(inputs: Reason_Policy_DeniedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pravidlá pracovného priestoru to nedovoľujú.`)
};

export const reason_rate_limit_beyond_deadline = /** @type {(inputs: Reason_Rate_Limit_Beyond_DeadlineInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Obmedzenie siete trvalo dlhšie, než sa dalo čakať.`)
};

export const reason_refresh_token_lost = /** @type {(inputs: Reason_Refresh_Token_LostInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Prihlásenie kanála sa stratilo. Pripojte ho znova.`)
};

export const reason_restore_quarantine = /** @type {(inputs: Reason_Restore_QuarantineInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Po obnovení zo zálohy bol zadržaný. Pred odoslaním ho skontrolujte.`)
};

export const reason_thread_incomplete = /** @type {(inputs: Reason_Thread_IncompleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Hlavný príspevok je už uverejnený, no odpoveď alebo komentár pod ním zlyhali.`)
};

export const reason_verify_inconclusive = /** @type {(inputs: Reason_Verify_InconclusiveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nepodarilo sa overiť, či je príspevok uverejnený.`)
};

export const reason_verify_window_elapsed = /** @type {(inputs: Reason_Verify_Window_ElapsedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Overovanie trvalo príliš dlho. Príspevok už možno je uverejnený.`)
};

export const reauth_passkey_body = /** @type {(inputs: Reauth_Passkey_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Použite prístupový kľúč: stačí odtlačok prsta, tvár alebo PIN zariadenia.`)
};

export const reauth_passkey_confirm = /** @type {(inputs: Reauth_Passkey_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Potvrdiť prístupovým kľúčom`)
};

export const reauth_passkey_failed = /** @type {(inputs: Reauth_Passkey_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`S prístupovým kľúčom sa to nepodarilo. Skúste to znova.`)
};

export const reauth_passkey_stale = /** @type {(inputs: Reauth_Passkey_StaleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše prístupové kľúče vznikli pre inú adresu a tu nefungujú. Odhláste sa a prihláste sa so záložným kódom.`)
};

export const reauth_passkey_stale_set_up = /** @type {(inputs: Reauth_Passkey_Stale_Set_UpInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaše prístupové kľúče vznikli pre inú adresu a tu nefungujú. Prihlásili ste sa so záložným kódom, takže si teraz môžete nastaviť nový druhý krok prihlásenia.`)
};

export const reauth_passkey_title = /** @type {(inputs: Reauth_Passkey_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Potvrďte, že ste to vy`)
};

export const reauth_set_up = /** @type {(inputs: Reauth_Set_UpInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastaviť`)
};

export const reauth_use_passkey = /** @type {(inputs: Reauth_Use_PasskeyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Použiť prístupový kľúč`)
};

export const reauth_use_password = /** @type {(inputs: Reauth_Use_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Použiť heslo a kód`)
};

export const repeat_after = /** @type {(inputs: Repeat_AfterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Po počte príspevkov`)
};

export const repeat_daily = /** @type {(inputs: Repeat_DailyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Každý deň`)
};

export const repeat_ends = /** @type {(inputs: Repeat_EndsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Koniec`)
};

export const repeat_every = /** @type {(inputs: Repeat_EveryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Interval`)
};

export const repeat_label = /** @type {(inputs: Repeat_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Opakovanie`)
};

export const repeat_monthly = /** @type {(inputs: Repeat_MonthlyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Každý mesiac`)
};

export const repeat_never = /** @type {(inputs: Repeat_NeverInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nikdy`)
};

export const repeat_on = /** @type {(inputs: Repeat_OnInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`K dátumu`)
};

export const repeat_warning = /** @type {(inputs: Repeat_WarningInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Niektoré siete odmietnu rovnaký text zopakovaný do týždňa. Text obmieňajte.`)
};

export const repeat_weekly = /** @type {(inputs: Repeat_WeeklyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Každý týždeň`)
};

export const reset_confirm = /** @type {(inputs: Reset_ConfirmInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zopakujte heslo`)
};

export const reset_invalid_link = /** @type {(inputs: Reset_Invalid_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkaz je neplatný alebo mu vypršala platnosť. Požiadajte o nový.`)
};

export const reset_mismatch = /** @type {(inputs: Reset_MismatchInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Heslá sa nezhodujú.`)
};

export const reset_missing_token = /** @type {(inputs: Reset_Missing_TokenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Otvorte túto stránku cez odkaz, ktorý ste dostali.`)
};

export const reset_password = /** @type {(inputs: Reset_PasswordInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nové heslo`)
};

export const reset_submit = /** @type {(inputs: Reset_SubmitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastaviť heslo`)
};

export const reset_submitting = /** @type {(inputs: Reset_SubmittingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ukladá sa…`)
};

export const reset_subtitle = /** @type {(inputs: Reset_SubtitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zvoľte si heslo k účtu v Kronaute.`)
};

export const reset_title = /** @type {(inputs: Reset_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastavte si heslo`)
};

export const restore_pause_notice = /** @type {(inputs: Restore_Pause_NoticeInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Po obnove je pozastavená ${i?.count} položka medzi API kľúčmi, agentmi, trvalými schváleniami a webhookmi. Kým ju nepotvrdíte, nič nerobí.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Po obnove sú pozastavené ${i?.count} položky medzi API kľúčmi, agentmi, trvalými schváleniami a webhookmi. Kým ich nepotvrdíte, nič nerobia.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Po obnove je pozastavených ${i?.count} položiek medzi API kľúčmi, agentmi, trvalými schváleniami a webhookmi. Kým ich nepotvrdíte, nič nerobia.`);
	return /** @type {LocalizedString} */ (`Po obnove je pozastavených ${i?.count} položiek medzi API kľúčmi, agentmi, trvalými schváleniami a webhookmi. Kým ich nepotvrdíte, nič nerobia.`)
};

export const restore_pause_review = /** @type {(inputs: Restore_Pause_ReviewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skontrolovať`)
};

export const series_count = /** @type {(inputs: Series_CountInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Končí po ${i?.count} príspevku`);
	return /** @type {LocalizedString} */ (`Končí po ${i?.count} príspevkoch`)
};

export const series_rule = /** @type {(inputs: Series_RuleInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (i?.freq === "daily" && countPlural === "one") return /** @type {LocalizedString} */ (`Každý deň`);
	if (i?.freq === "daily" && countPlural === "few") return /** @type {LocalizedString} */ (`Každé ${i?.count} dni`);
	if (i?.freq === "weekly" && countPlural === "one") return /** @type {LocalizedString} */ (`Každý týždeň: ${i?.days}`);
	if (i?.freq === "weekly" && countPlural === "few") return /** @type {LocalizedString} */ (`Každé ${i?.count} týždne: ${i?.days}`);
	if (i?.freq === "daily") return /** @type {LocalizedString} */ (`Každých ${i?.count} dní`);
	if (i?.freq === "weekly") return /** @type {LocalizedString} */ (`Každých ${i?.count} týždňov: ${i?.days}`);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Každý mesiac, ${i?.day}. deň`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Každé ${i?.count} mesiace, ${i?.day}. deň`);
	return /** @type {LocalizedString} */ (`Každých ${i?.count} mesiacov, ${i?.day}. deň`)
};

export const series_until = /** @type {(inputs: Series_UntilInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Končí ${i?.date}`)
};

export const settings_save = /** @type {(inputs: Settings_SaveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uložiť`)
};

export const settings_title = /** @type {(inputs: Settings_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastavenia`)
};

export const standing_keep = /** @type {(inputs: Standing_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Ponechať`)
};

export const standing_notice = /** @type {(inputs: Standing_NoticeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Naplánoval to API kľúč na základe trvalého schválenia. Ak to presuniete, odplánujete alebo zrušíte, kľúč to môže naplánovať znova.`)
};

export const standing_revoke = /** @type {(inputs: Standing_RevokeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušiť trvalé schválenie`)
};

export const standing_revoke_body = /** @type {(inputs: Standing_Revoke_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Všetky príspevky, ktoré sú podľa neho ešte naplánované, sa vrátia medzi koncepty. Kým niekto neudelí nové, kľúč nemôže na tomto kanáli plánovať bez schválenia.`)
};

export const standing_revoke_named = /** @type {(inputs: Standing_Revoke_NamedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Zrušiť trvalé schválenie pre ${i?.channel}`)
};

export const standing_revoke_short = /** @type {(inputs: Standing_Revoke_ShortInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušiť`)
};

export const standing_revoke_title = /** @type {(inputs: Standing_Revoke_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zrušiť toto trvalé schválenie?`)
};

export const standing_revoked = /** @type {(inputs: Standing_RevokedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Trvalé schválenie je zrušené.`)
};

export const standing_row_cap = /** @type {(inputs: Standing_Row_CapInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Denný limit: ${i?.count}`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Denný limit: ${i?.count}`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Denný limit: ${i?.count}`);
	return /** @type {LocalizedString} */ (`Denný limit: ${i?.count}`)
};

export const standing_row_paused = /** @type {(inputs: Standing_Row_PausedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pozastavené po obnove`)
};

export const standing_row_until = /** @type {(inputs: Standing_Row_UntilInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Platí do ${i?.date}`)
};

export const standing_row_used = /** @type {(inputs: Standing_Row_UsedInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Zatiaľ naplánovaný ${i?.count}`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Zatiaľ naplánované ${i?.count}`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Zatiaľ naplánovaných ${i?.count}`);
	return /** @type {LocalizedString} */ (`Zatiaľ naplánovaných ${i?.count}`)
};

export const tags_add = /** @type {(inputs: Tags_AddInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pridať štítok`)
};

export const tags_create = /** @type {(inputs: Tags_CreateInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Vytvoriť štítok „${i?.name}“`)
};

export const tags_exists = /** @type {(inputs: Tags_ExistsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Štítok s týmto názvom už existuje.`)
};

export const tags_full = /** @type {(inputs: Tags_FullInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Príspevok môže mať najviac ${i?.count} štítok.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`Príspevok môže mať najviac ${i?.count} štítky.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`Príspevok môže mať najviac ${i?.count} štítka.`);
	return /** @type {LocalizedString} */ (`Príspevok môže mať najviac ${i?.count} štítkov.`)
};

export const tags_label = /** @type {(inputs: Tags_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Štítky`)
};

export const tags_limit = /** @type {(inputs: Tags_LimitInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Tento pracovný priestor už má maximálny počet štítkov. Najprv niektorý odstráňte v Nastaveniach.`)
};

export const tags_no_match = /** @type {(inputs: Tags_No_MatchInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Žiadny štítok nezodpovedá hľadaniu`)
};

export const tags_none = /** @type {(inputs: Tags_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Bez štítkov`)
};

export const tags_out_of_scope = /** @type {(inputs: Tags_Out_Of_ScopeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Máte prístup len k časti tohto pracovného priestoru, preto nemôžete vytvárať štítky.`)
};

export const tags_remove = /** @type {(inputs: Tags_RemoveInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Odstrániť štítok ${i?.name}`)
};

export const technical_details = /** @type {(inputs: Technical_DetailsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Technické podrobnosti`)
};

export const theme_dark = /** @type {(inputs: Theme_DarkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vzhľad: tmavý`)
};

export const theme_light = /** @type {(inputs: Theme_LightInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vzhľad: svetlý`)
};

export const tiktok_approver_chose = /** @type {(inputs: Tiktok_Approver_ChoseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastavenia TikToku pochádzajú zo schválenia.`)
};

export const tiktok_approver_picks = /** @type {(inputs: Tiktok_Approver_PicksInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastavenia TikToku vyberie schvaľovateľ pri schválení.`)
};

export const tiktok_branded = /** @type {(inputs: Tiktok_BrandedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Značkový obsah`)
};

export const tiktok_branded_consent = /** @type {(inputs: Tiktok_Branded_ConsentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uverejnením súhlasíte so Zásadami pre značkový obsah a s Potvrdením o používaní hudby od TikToku.`)
};

export const tiktok_branded_hint = /** @type {(inputs: Tiktok_Branded_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Propagujete inú značku alebo tretiu stranu.`)
};

export const tiktok_branded_link = /** @type {(inputs: Tiktok_Branded_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zásady pre značkový obsah`)
};

export const tiktok_branded_private = /** @type {(inputs: Tiktok_Branded_PrivateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Viditeľnosť značkového obsahu nemôže byť súkromná.`)
};

export const tiktok_comment = /** @type {(inputs: Tiktok_CommentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Komentovať`)
};

export const tiktok_disclose = /** @type {(inputs: Tiktok_DiscloseInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Označiť komerčný obsah`)
};

export const tiktok_disclose_hint = /** @type {(inputs: Tiktok_Disclose_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Zapnite, ak video propaguje vás, tretiu stranu alebo oboch.`)
};

export const tiktok_disclose_missing = /** @type {(inputs: Tiktok_Disclose_MissingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uveďte, či obsah propaguje vás, tretiu stranu alebo oboch.`)
};

export const tiktok_duet = /** @type {(inputs: Tiktok_DuetInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Duet`)
};

export const tiktok_interactions = /** @type {(inputs: Tiktok_InteractionsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Divákom povoliť`)
};

export const tiktok_label_paid = /** @type {(inputs: Tiktok_Label_PaidInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaša fotka alebo video dostane označenie „Platené partnerstvo“.`)
};

export const tiktok_label_promotional = /** @type {(inputs: Tiktok_Label_PromotionalInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaša fotka alebo video dostane označenie „Propagačný obsah“.`)
};

export const tiktok_music_consent = /** @type {(inputs: Tiktok_Music_ConsentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Uverejnením súhlasíte s Potvrdením o používaní hudby od TikToku.`)
};

export const tiktok_music_link = /** @type {(inputs: Tiktok_Music_LinkInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Potvrdenie o používaní hudby`)
};

export const tiktok_panel_title = /** @type {(inputs: Tiktok_Panel_TitleInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`TikTok: ${i?.channel}`)
};

export const tiktok_posting_as = /** @type {(inputs: Tiktok_Posting_AsInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Uverejní sa ako ${i?.nickname}`)
};

export const tiktok_privacy = /** @type {(inputs: Tiktok_PrivacyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kto môže video pozerať`)
};

export const tiktok_privacy_followers = /** @type {(inputs: Tiktok_Privacy_FollowersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Sledovatelia`)
};

export const tiktok_privacy_friends = /** @type {(inputs: Tiktok_Privacy_FriendsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Priatelia`)
};

export const tiktok_privacy_only_me = /** @type {(inputs: Tiktok_Privacy_Only_MeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Iba ja`)
};

export const tiktok_privacy_public = /** @type {(inputs: Tiktok_Privacy_PublicInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Všetci`)
};

export const tiktok_private_until_audit = /** @type {(inputs: Tiktok_Private_Until_AuditInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kým TikTok neskontroluje aplikáciu tohto servera, príspevky vidí iba ich autor.`)
};

export const tiktok_processing = /** @type {(inputs: Tiktok_ProcessingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Po odoslaní môže trvať niekoľko minút, kým TikTok video spracuje a zobrazí v profile.`)
};

export const tiktok_retry = /** @type {(inputs: Tiktok_RetryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skúsiť znova`)
};

export const tiktok_stitch = /** @type {(inputs: Tiktok_StitchInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Stitch`)
};

export const tiktok_turned_off = /** @type {(inputs: Tiktok_Turned_OffInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vypnuté v nastaveniach TikToku`)
};

export const tiktok_unreachable = /** @type {(inputs: Tiktok_UnreachableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`TikTok momentálne nie je dostupný.`)
};

export const tiktok_your_brand = /** @type {(inputs: Tiktok_Your_BrandInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Vaša značka`)
};

export const tiktok_your_brand_hint = /** @type {(inputs: Tiktok_Your_Brand_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Propagujete seba alebo vlastnú firmu.`)
};

export const video_cleared = /** @type {(inputs: Video_ClearedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Video bolo po uverejnení vymazané`)
};

export const warning_direction = /** @type {(inputs: Warning_DirectionInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skryté značky menia poradie, v akom sa text zobrazuje. Môže sa čítať inak, než je napísaný.`)
};

export const warning_hidden = /** @type {(inputs: Warning_HiddenInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("sk", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`V texte je ${i?.count} znak, ktorý nevidno.`);
	if (countPlural === "few") return /** @type {LocalizedString} */ (`V texte sú ${i?.count} znaky, ktoré nevidno.`);
	if (countPlural === "many") return /** @type {LocalizedString} */ (`V texte je ${i?.count} znaku, ktorý nevidno.`);
	if (countPlural === "other") return /** @type {LocalizedString} */ (`V texte je ${i?.count} znakov, ktoré nevidno.`);
	return /** @type {LocalizedString} */ ("warning_hidden");
};

export const warning_hidden_text = /** @type {(inputs: Warning_Hidden_TextInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Je v nich napísané: ${i?.text}`)
};

export const warning_incomplete = /** @type {(inputs: Warning_IncompleteInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Časť obsahu sa nepodarilo skontrolovať. Prečítajte si ho pozorne.`)
};

export const warning_link_credentials = /** @type {(inputs: Warning_Link_CredentialsInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.host}: adresa sa začína iným názvom, ale vedie sem.`)
};

export const warning_link_encoded = /** @type {(inputs: Warning_Link_EncodedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.host}: adresa je zapísaná v kóde a môže sa zobraziť ako iný názov.`)
};

export const warning_link_ip_address = /** @type {(inputs: Warning_Link_Ip_AddressInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.host}: odkaz vedie na číselnú adresu namiesto názvu stránky.`)
};

export const warning_link_lookalike = /** @type {(inputs: Warning_Link_LookalikeInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.host}: adresa obsahuje znaky, ktoré sa podobajú na iné písmená.`)
};

export const warning_link_malformed = /** @type {(inputs: Warning_Link_MalformedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.host}: adresa je zapísaná nesprávne a môže viesť inam.`)
};

export const warning_link_masked = /** @type {(inputs: Warning_Link_MaskedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.host}: text odkazu uvádza inú stránku.`)
};

export const warning_links = /** @type {(inputs: Warning_LinksInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Odkazy vedú na:`)
};

export const warning_settings = /** @type {(inputs: Warning_SettingsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nastavenia siete, ktoré táto stránka nezobrazuje, obsahujú alebo môžu obsahovať odkaz alebo skryté znaky. Opýtajte sa na ne odosielateľa.`)
};

export const warning_title = /** @type {(inputs: Warning_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skontrolujte pred rozhodnutím`)
};

export const workspace_label = /** @type {(inputs: Workspace_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Pracovný priestor`)
};

export const write_retry = /** @type {(inputs: Write_RetryInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Skúsiť znova`)
};

export const write_retry_safe = /** @type {(inputs: Write_Retry_SafeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Opakovaný pokus to neurobí dvakrát.`)
};
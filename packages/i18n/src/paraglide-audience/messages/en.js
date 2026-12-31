/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} Audience_AllInputs */
/** @typedef {{}} Audience_All_ChannelsInputs */
/** @typedef {{}} Audience_AnswerInputs */
/** @typedef {{}} Audience_ChangedInputs */
/** @typedef {{}} Audience_Channel_GoneInputs */
/** @typedef {{}} Audience_Channel_ItselfInputs */
/** @typedef {{}} Audience_CheckInputs */
/** @typedef {{}} Audience_Check_DoneInputs */
/** @typedef {{}} Audience_Check_NothingInputs */
/** @typedef {{}} Audience_Check_RecentInputs */
/** @typedef {{}} Audience_Check_ReconnectInputs */
/** @typedef {{}} Audience_Check_SlowInputs */
/** @typedef {{ when: NonNullable<unknown> }} Audience_CheckedInputs */
/** @typedef {{}} Audience_CheckingInputs */
/** @typedef {{}} Audience_Empty_BodyInputs */
/** @typedef {{}} Audience_Empty_FilterInputs */
/** @typedef {{}} Audience_Empty_TitleInputs */
/** @typedef {{ network: NonNullable<unknown> }} Audience_EndedInputs */
/** @typedef {{}} Audience_Filter_ChannelInputs */
/** @typedef {{}} Audience_Filter_StateInputs */
/** @typedef {{}} Audience_GoneInputs */
/** @typedef {{}} Audience_Hidden_PostInputs */
/** @typedef {{}} Audience_Load_FailedInputs */
/** @typedef {{}} Audience_Mark_DoneInputs */
/** @typedef {{}} Audience_Mark_UndoneInputs */
/** @typedef {{}} Audience_MoreInputs */
/** @typedef {{ network: NonNullable<unknown> }} Audience_More_On_NetworkInputs */
/** @typedef {{}} Audience_Never_CheckedInputs */
/** @typedef {{}} Audience_No_Channels_BodyInputs */
/** @typedef {{}} Audience_No_Channels_TitleInputs */
/** @typedef {{}} Audience_NoneInputs */
/** @typedef {{ network: NonNullable<unknown> }} Audience_On_NetworkInputs */
/** @typedef {{ network: NonNullable<unknown> }} Audience_OpenInputs */
/** @typedef {{ network: NonNullable<unknown> }} Audience_Post_GoneInputs */
/** @typedef {{ channel: NonNullable<unknown> }} Audience_ReconnectInputs */
/** @typedef {{}} Audience_RemoveInputs */
/** @typedef {{}} Audience_Remove_AskInputs */
/** @typedef {{ network: NonNullable<unknown> }} Audience_Remove_BodyInputs */
/** @typedef {{}} Audience_Remove_KeepInputs */
/** @typedef {{}} Audience_Remove_TitleInputs */
/** @typedef {{}} Audience_RemovedInputs */
/** @typedef {{}} Audience_SomeoneInputs */
/** @typedef {{}} Audience_State_AnsweredInputs */
/** @typedef {{}} Audience_State_DoneInputs */
/** @typedef {{}} Audience_State_NewInputs */
/** @typedef {{}} Audience_Text_ChangedInputs */
/** @typedef {{}} Audience_To_ChannelsInputs */
/** @typedef {{}} Audience_UnderInputs */
/** @typedef {{}} Audience_UntitledInputs */


export const audience_all = /** @type {(inputs: Audience_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`All comments`)
};

export const audience_all_channels = /** @type {(inputs: Audience_All_ChannelsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`All channels`)
};

export const audience_answer = /** @type {(inputs: Audience_AnswerInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your answer`)
};

export const audience_changed = /** @type {(inputs: Audience_ChangedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Changed by its writer`)
};

export const audience_channel_gone = /** @type {(inputs: Audience_Channel_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Unknown channel`)
};

export const audience_channel_itself = /** @type {(inputs: Audience_Channel_ItselfInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your channel`)
};

export const audience_check = /** @type {(inputs: Audience_CheckInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Check now`)
};

export const audience_check_done = /** @type {(inputs: Audience_Check_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Kronaut is reading the comments. New ones show up here by themselves.`)
};

export const audience_check_nothing = /** @type {(inputs: Audience_Check_NothingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`There is no live post from the last 30 days to check.`)
};

export const audience_check_recent = /** @type {(inputs: Audience_Check_RecentInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`These comments were checked a moment ago. Try again in a few minutes.`)
};

export const audience_check_reconnect = /** @type {(inputs: Audience_Check_ReconnectInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Connect the channel again first. Until then Kronaut can't read its comments.`)
};

export const audience_check_slow = /** @type {(inputs: Audience_Check_SlowInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This takes longer than usual. New comments will show up here by themselves.`)
};

export const audience_checked = /** @type {(inputs: Audience_CheckedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Last checked ${i?.when}`)
};

export const audience_checking = /** @type {(inputs: Audience_CheckingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Checking…`)
};

export const audience_empty_body = /** @type {(inputs: Audience_Empty_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`What people write under your live posts shows up here.`)
};

export const audience_empty_filter = /** @type {(inputs: Audience_Empty_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No comment matches these filters.`)
};

export const audience_empty_title = /** @type {(inputs: Audience_Empty_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`No comments here`)
};

export const audience_ended = /** @type {(inputs: Audience_EndedInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kronaut reads comments for 30 days after a post goes live. Later ones are on ${i?.network}.`)
};

export const audience_filter_channel = /** @type {(inputs: Audience_Filter_ChannelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Channel`)
};

export const audience_filter_state = /** @type {(inputs: Audience_Filter_StateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Status`)
};

export const audience_gone = /** @type {(inputs: Audience_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`This comment is no longer there.`)
};

export const audience_hidden_post = /** @type {(inputs: Audience_Hidden_PostInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A post that also goes to channels you can't see`)
};

export const audience_load_failed = /** @type {(inputs: Audience_Load_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The comments could not be loaded. Try again.`)
};

export const audience_mark_done = /** @type {(inputs: Audience_Mark_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Mark as done`)
};

export const audience_mark_undone = /** @type {(inputs: Audience_Mark_UndoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Not done yet`)
};

export const audience_more = /** @type {(inputs: Audience_MoreInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Show more`)
};

export const audience_more_on_network = /** @type {(inputs: Audience_More_On_NetworkInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Kronaut doesn't show every comment under this post. The rest is on ${i?.network}.`)
};

export const audience_never_checked = /** @type {(inputs: Audience_Never_CheckedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Not checked yet`)
};

export const audience_no_channels_body = /** @type {(inputs: Audience_No_Channels_BodyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Connect an Instagram channel and the comments under its posts show up here.`)
};

export const audience_no_channels_title = /** @type {(inputs: Audience_No_Channels_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Comments from Instagram, in one place`)
};

export const audience_none = /** @type {(inputs: Audience_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`There are no comments to show.`)
};

export const audience_on_network = /** @type {(inputs: Audience_On_NetworkInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Comments on ${i?.network}`)
};

export const audience_open = /** @type {(inputs: Audience_OpenInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Open on ${i?.network}`)
};

export const audience_post_gone = /** @type {(inputs: Audience_Post_GoneInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`This post is no longer on ${i?.network}.`)
};

export const audience_reconnect = /** @type {(inputs: Audience_ReconnectInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Connect ${i?.channel} again so that Kronaut can read its comments.`)
};

export const audience_remove = /** @type {(inputs: Audience_RemoveInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Remove from Kronaut`)
};

export const audience_remove_ask = /** @type {(inputs: Audience_Remove_AskInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Remove`)
};

export const audience_remove_body = /** @type {(inputs: Audience_Remove_BodyInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`Its text and author leave Kronaut for good. The comment stays on ${i?.network}.`)
};

export const audience_remove_keep = /** @type {(inputs: Audience_Remove_KeepInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Keep it`)
};

export const audience_remove_title = /** @type {(inputs: Audience_Remove_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Remove this comment from Kronaut?`)
};

export const audience_removed = /** @type {(inputs: Audience_RemovedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The comment was removed from Kronaut.`)
};

export const audience_someone = /** @type {(inputs: Audience_SomeoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Someone`)
};

export const audience_state_answered = /** @type {(inputs: Audience_State_AnsweredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Answered`)
};

export const audience_state_done = /** @type {(inputs: Audience_State_DoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Done`)
};

export const audience_state_new = /** @type {(inputs: Audience_State_NewInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`New`)
};

export const audience_text_changed = /** @type {(inputs: Audience_Text_ChangedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Its writer changed this comment. Read the new text first.`)
};

export const audience_to_channels = /** @type {(inputs: Audience_To_ChannelsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Go to channels`)
};

export const audience_under = /** @type {(inputs: Audience_UnderInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Written under a comment by`)
};

export const audience_untitled = /** @type {(inputs: Audience_UntitledInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Post without text`)
};
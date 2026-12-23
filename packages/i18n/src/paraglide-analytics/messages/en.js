/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} Stats_ChannelInputs */
/** @typedef {{}} Stats_Channel_FilterInputs */
/** @typedef {{}} Stats_Channel_Filter_AllInputs */
/** @typedef {{}} Stats_Channel_Filter_GoneInputs */
/** @typedef {{}} Stats_Channels_TitleInputs */
/** @typedef {{}} Stats_DayInputs */
/** @typedef {{}} Stats_EmptyInputs */
/** @typedef {{}} Stats_Empty_FilteredInputs */
/** @typedef {{}} Stats_EngagementsInputs */
/** @typedef {{}} Stats_Engagements_HintInputs */
/** @typedef {{}} Stats_Follower_ChangeInputs */
/** @typedef {{}} Stats_Follower_Change_HintInputs */
/** @typedef {{}} Stats_FollowersInputs */
/** @typedef {{}} Stats_Load_FailedInputs */
/** @typedef {{}} Stats_No_AccessInputs */
/** @typedef {{}} Stats_Open_PostInputs */
/** @typedef {{}} Stats_Per_Day_TitleInputs */
/** @typedef {{ count: NonNullable<unknown>, day: NonNullable<unknown> }} Stats_Per_Day_ValueInputs */
/** @typedef {{}} Stats_PostInputs */
/** @typedef {{}} Stats_PublishedInputs */
/** @typedef {{}} Stats_Published_AtInputs */
/** @typedef {{}} Stats_Published_HintInputs */
/** @typedef {{ count: NonNullable<unknown> }} Stats_Range_DaysInputs */
/** @typedef {{}} Stats_Range_LabelInputs */
/** @typedef {{ from: NonNullable<unknown>, to: NonNullable<unknown> }} Stats_Range_NoteInputs */
/** @typedef {{}} Stats_RateInputs */
/** @typedef {{}} Stats_Rate_HintInputs */
/** @typedef {{}} Stats_Show_TableInputs */
/** @typedef {{}} Stats_Top_TitleInputs */
/** @typedef {{}} Stats_Trend_GapInputs */
/** @typedef {{}} Stats_Trend_NoneInputs */
/** @typedef {{ unit: NonNullable<unknown> }} Stats_Trend_NoteInputs */
/** @typedef {{}} Stats_Trend_NothingInputs */
/** @typedef {{ from: NonNullable<unknown>, to: NonNullable<unknown> }} Stats_Trend_SpanInputs */
/** @typedef {{ unit: NonNullable<unknown> }} Stats_Trend_TitleInputs */
/** @typedef {{}} Stats_Trend_WhenInputs */
/** @typedef {{ type: NonNullable<unknown> }} Stats_TypeInputs */
/** @typedef {{}} Stats_Type_FilterInputs */
/** @typedef {{}} Stats_Type_Filter_AllInputs */
/** @typedef {{}} Stats_ViewsInputs */
/** @typedef {{}} Stats_Views_HintInputs */
import * as __paraglideRegistry from "../registry.js"


export const stats_channel = /** @type {(inputs: Stats_ChannelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Channel`)
};

export const stats_channel_filter = /** @type {(inputs: Stats_Channel_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Filter by channel`)
};

export const stats_channel_filter_all = /** @type {(inputs: Stats_Channel_Filter_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`All channels`)
};

export const stats_channel_filter_gone = /** @type {(inputs: Stats_Channel_Filter_GoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Selected channel`)
};

export const stats_channels_title = /** @type {(inputs: Stats_Channels_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Channels`)
};

export const stats_day = /** @type {(inputs: Stats_DayInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Day`)
};

export const stats_empty = /** @type {(inputs: Stats_EmptyInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nothing was published in this period.`)
};

export const stats_empty_filtered = /** @type {(inputs: Stats_Empty_FilteredInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nothing matches these filters in this period.`)
};

export const stats_engagements = /** @type {(inputs: Stats_EngagementsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Engagements`)
};

export const stats_engagements_hint = /** @type {(inputs: Stats_Engagements_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Likes, reposts, replies, quotes, comments, shares, reactions, bookmarks and saves.`)
};

export const stats_follower_change = /** @type {(inputs: Stats_Follower_ChangeInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Follower change`)
};

export const stats_follower_change_hint = /** @type {(inputs: Stats_Follower_Change_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Channels that report their followers, over this period.`)
};

export const stats_followers = /** @type {(inputs: Stats_FollowersInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Followers`)
};

export const stats_load_failed = /** @type {(inputs: Stats_Load_FailedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`The statistics couldn't be loaded. Try again.`)
};

export const stats_no_access = /** @type {(inputs: Stats_No_AccessInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Your role can't see statistics in this workspace. Ask an admin.`)
};

export const stats_open_post = /** @type {(inputs: Stats_Open_PostInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Open the post`)
};

export const stats_per_day_title = /** @type {(inputs: Stats_Per_Day_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Published per day`)
};

export const stats_per_day_value = /** @type {(inputs: Stats_Per_Day_ValueInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`${i?.day}: ${i?.count} published`);
	return /** @type {LocalizedString} */ (`${i?.day}: ${i?.count} published`)
};

export const stats_post = /** @type {(inputs: Stats_PostInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Post`)
};

export const stats_published = /** @type {(inputs: Stats_PublishedInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Published`)
};

export const stats_published_at = /** @type {(inputs: Stats_Published_AtInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Published at`)
};

export const stats_published_hint = /** @type {(inputs: Stats_Published_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`A post on three channels counts three times.`)
};

export const stats_range_days = /** @type {(inputs: Stats_Range_DaysInputs) => LocalizedString} */ (i) => {
	const countPlural = __paraglideRegistry.plural("en", i?.count, {}, true);
	if (countPlural === "one") return /** @type {LocalizedString} */ (`Last ${i?.count} day`);
	return /** @type {LocalizedString} */ (`Last ${i?.count} days`)
};

export const stats_range_label = /** @type {(inputs: Stats_Range_LabelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Period`)
};

export const stats_range_note = /** @type {(inputs: Stats_Range_NoteInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.from} – ${i?.to} (UTC), by publish date`)
};

export const stats_rate = /** @type {(inputs: Stats_RateInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Engagement rate`)
};

export const stats_rate_hint = /** @type {(inputs: Stats_Rate_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Engagements per view, only from posts that report both.`)
};

export const stats_show_table = /** @type {(inputs: Stats_Show_TableInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Show as a table`)
};

export const stats_top_title = /** @type {(inputs: Stats_Top_TitleInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Top posts`)
};

export const stats_trend_gap = /** @type {(inputs: Stats_Trend_GapInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Something was published, but there is no number for it: not read yet, or not reported by the network.`)
};

export const stats_trend_none = /** @type {(inputs: Stats_Trend_NoneInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`There are no numbers for this period: not read yet, or not reported by the networks.`)
};

export const stats_trend_note = /** @type {(inputs: Stats_Trend_NoteInputs) => LocalizedString} */ (i) => {
	if (i?.unit === "week") return /** @type {LocalizedString} */ (`Each bar adds up the latest numbers of what was published then. Newer posts are still growing: Kronaut reads their numbers for up to 30 days. The first bar can cover fewer than seven days.`);
	return /** @type {LocalizedString} */ (`Each bar adds up the latest numbers of what was published then. Newer posts are still growing: Kronaut reads their numbers for up to 30 days.`)
};

export const stats_trend_nothing = /** @type {(inputs: Stats_Trend_NothingInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Nothing published`)
};

export const stats_trend_span = /** @type {(inputs: Stats_Trend_SpanInputs) => LocalizedString} */ (i) => {
	return /** @type {LocalizedString} */ (`${i?.from} – ${i?.to}`)
};

export const stats_trend_title = /** @type {(inputs: Stats_Trend_TitleInputs) => LocalizedString} */ (i) => {
	if (i?.unit === "week") return /** @type {LocalizedString} */ (`Results by publish week`);
	return /** @type {LocalizedString} */ (`Results by publish day`)
};

export const stats_trend_when = /** @type {(inputs: Stats_Trend_WhenInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Published on`)
};

export const stats_type = /** @type {(inputs: Stats_TypeInputs) => LocalizedString} */ (i) => {
	if (i?.type === "post") return /** @type {LocalizedString} */ (`Post`);
	if (i?.type === "image") return /** @type {LocalizedString} */ (`Image`);
	if (i?.type === "carousel") return /** @type {LocalizedString} */ (`Carousel`);
	if (i?.type === "reel") return /** @type {LocalizedString} */ (`Reel`);
	if (i?.type === "video") return /** @type {LocalizedString} */ (`Video`);
	if (i?.type === "pin") return /** @type {LocalizedString} */ (`Pin`);
	if (i?.type === "message") return /** @type {LocalizedString} */ (`Message`);
	if (i?.type === "media") return /** @type {LocalizedString} */ (`Message with media`);
	return /** @type {LocalizedString} */ (`${i?.type}`)
};

export const stats_type_filter = /** @type {(inputs: Stats_Type_FilterInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Filter by post type`)
};

export const stats_type_filter_all = /** @type {(inputs: Stats_Type_Filter_AllInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`All post types`)
};

export const stats_views = /** @type {(inputs: Stats_ViewsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Views`)
};

export const stats_views_hint = /** @type {(inputs: Stats_Views_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Only from networks that report views.`)
};
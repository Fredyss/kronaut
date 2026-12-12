/** @typedef {import('../runtime.js').LocalizedString} LocalizedString */
/** @typedef {{}} Stats_ChannelInputs */
/** @typedef {{}} Stats_Channels_TitleInputs */
/** @typedef {{}} Stats_DayInputs */
/** @typedef {{}} Stats_EmptyInputs */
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
/** @typedef {{}} Stats_ViewsInputs */
/** @typedef {{}} Stats_Views_HintInputs */
import * as __paraglideRegistry from "../registry.js"


export const stats_channel = /** @type {(inputs: Stats_ChannelInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Channel`)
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

export const stats_views = /** @type {(inputs: Stats_ViewsInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Views`)
};

export const stats_views_hint = /** @type {(inputs: Stats_Views_HintInputs) => LocalizedString} */ () => {
	return /** @type {LocalizedString} */ (`Only from networks that report views.`)
};
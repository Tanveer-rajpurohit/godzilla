use godzilla_core::day::{Day, Weekday};
use godzilla_core::food::*;
use godzilla_core::quests::streak;
use godzilla_core::weight::*;

fn w(day: i32, kg: f32) -> WeighIn {
    WeighIn { day: Day(day), kg }
}

#[test]
fn knows_the_weekday() {
    assert_eq!(Day(0).weekday(), Weekday::Thu);
    assert_eq!(Day(4).weekday(), Weekday::Mon);
    assert_eq!(Day(-1).weekday(), Weekday::Wed);
}

#[test]
fn countdown_stops_at_zero() {
    assert_eq!(Day(100).days_until(Day(130)), 30);
    assert_eq!(Day(130).days_until(Day(130)), 0);
    assert_eq!(Day(131).days_until(Day(130)), 0);
}

#[test]
fn weight_needs_two_weeks_of_data() {
    assert_eq!(status(Day(14), &[]), WeightStatus::NeedMoreData);
    assert_eq!(status(Day(14), &[w(14, 60.0)]), WeightStatus::NeedMoreData);
}

#[test]
fn warns_when_the_weekly_average_falls_more_than_half_a_kilo() {
    let log = [w(2, 60.0), w(6, 60.0), w(9, 59.0), w(13, 59.0)];
    assert_eq!(status(Day(14), &log), WeightStatus::Dropping);
}

#[test]
fn exactly_half_a_kilo_is_still_steady() {
    let log = [w(2, 60.0), w(13, 59.5)];
    assert_eq!(status(Day(14), &log), WeightStatus::Steady);
}

#[test]
fn a_slow_loss_is_caught_too() {
    // 0.4 kg a week never looks like much from one week to the next.
    let log: Vec<_> = (0..8).map(|i| w(i * 7, 60.0 - 0.4 * i as f32)).collect();
    assert_eq!(status(Day(14), &log[..3]), WeightStatus::Steady);
    assert_eq!(status(Day(21), &log[..4]), WeightStatus::Dropping);
    assert_eq!(status(Day(49), &log), WeightStatus::Dropping);
}

#[test]
fn one_kilo_below_the_start_is_still_steady() {
    let log = [w(0, 60.0), w(20, 59.0), w(28, 59.0)];
    assert_eq!(status(Day(28), &log), WeightStatus::Steady);
}

#[test]
fn one_low_morning_is_not_a_warning() {
    let log = [w(2, 60.0), w(6, 60.0), w(9, 60.0), w(11, 60.0), w(13, 59.0)];
    assert_eq!(status(Day(14), &log), WeightStatus::Steady);
}

#[test]
fn protein_target_is_1_6_grams_per_kilo() {
    assert_eq!(protein_target(60.0), Some(96));
}

#[test]
fn protein_target_rejects_nonsense_weights() {
    for kg in [0.0, -5.0, 29.9, 250.1, f32::NAN, f32::INFINITY] {
        assert_eq!(protein_target(kg), None, "{kg}");
    }
}

#[test]
fn protein_left_never_goes_below_zero() {
    assert_eq!(protein_left(96, &[]), 96);
    assert_eq!(protein_left(96, &[30, 20]), 46);
    assert_eq!(protein_left(96, &[60, 60]), 0);
}

#[test]
fn streak_counts_days_in_a_row() {
    assert_eq!(streak(Day(10), &[]), 0);
    assert_eq!(streak(Day(10), &[Day(8), Day(9), Day(10)]), 3);
}

#[test]
fn streak_survives_until_today_is_over() {
    assert_eq!(streak(Day(10), &[Day(8), Day(9)]), 2);
}

#[test]
fn streak_breaks_after_a_missed_day() {
    assert_eq!(streak(Day(10), &[Day(7), Day(8)]), 0);
    assert_eq!(streak(Day(10), &[Day(6), Day(7), Day(10)]), 1);
}

#[test]
fn streak_ignores_order_and_repeats() {
    assert_eq!(streak(Day(10), &[Day(10), Day(9), Day(10)]), 2);
}

use godzilla_core::day::Weekday::*;
use godzilla_core::social::*;

fn did(level: u8, fear: u8) -> Attempt {
    Attempt {
        level,
        done: true,
        fear,
    }
}

fn skipped(level: u8) -> Attempt {
    Attempt {
        level,
        done: false,
        fear: 9,
    }
}

#[test]
fn starts_at_the_easiest_level() {
    assert_eq!(next_level(&[]), 1);
}

#[test]
fn three_calm_wins_in_a_row_move_up() {
    assert_eq!(next_level(&[did(1, 4), did(1, 3), did(1, 4)]), 2);
}

#[test]
fn two_wins_are_not_enough() {
    assert_eq!(next_level(&[did(1, 2), did(1, 2)]), 1);
}

#[test]
fn stays_while_it_still_feels_scary() {
    assert_eq!(next_level(&[did(2, 8), did(2, 7), did(2, 5)]), 2);
}

#[test]
fn wins_at_an_older_level_do_not_count() {
    assert_eq!(next_level(&[did(1, 1), did(2, 1), did(2, 1)]), 2);
}

#[test]
fn two_skips_in_a_row_step_down() {
    assert_eq!(next_level(&[skipped(3), skipped(3)]), 2);
}

#[test]
fn never_goes_past_the_ends() {
    assert_eq!(next_level(&[skipped(1), skipped(1)]), 1);
    let top = did(TOP_LEVEL, 0);
    assert_eq!(next_level(&[top, top, top]), TOP_LEVEL);
}

#[test]
fn each_day_has_its_english_drill() {
    for (d, want) in [
        (Mon, Drill::CopySpeaker),
        (Tue, Drill::ThreeTwoOne),
        (Wed, Drill::OnTheSpot),
        (Thu, Drill::CopySpeaker),
        (Fri, Drill::ThreeTwoOne),
        (Sat, Drill::OnTheSpot),
        (Sun, Drill::LookBack),
    ] {
        assert_eq!(drill(d), want, "{d:?}");
    }
}

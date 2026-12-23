use godzilla_core::day::Weekday::*;
use godzilla_core::training::*;

const PUSH: Scheme = Scheme {
    sets: 3,
    low: 5,
    high: 8,
    rest_seconds: 120,
};

fn did(done: &[u16]) -> Session {
    Session {
        done: done.to_vec(),
        pain: false,
    }
}

#[test]
fn week_has_three_strength_days_three_walks_and_a_rest() {
    for d in [Mon, Wed, Fri] {
        assert_eq!(day_kind(d), DayKind::Strength);
    }
    for d in [Tue, Thu, Sat] {
        assert_eq!(day_kind(d), DayKind::Walk);
    }
    assert_eq!(day_kind(Sun), DayKind::Rest);
}

#[test]
fn strength_day_starts_with_push_ups_and_covers_all_six_moves() {
    let w = workout(Mon);
    assert_eq!(w[0], (Exercise::PushUp, PUSH));
    let moves: Vec<_> = w.iter().map(|(e, _)| *e).collect();
    assert_eq!(moves.len(), 6);
    for e in [
        Exercise::BackpackRow,
        Exercise::SplitSquat,
        Exercise::BackpackDeadlift,
        Exercise::BackpackPress,
        Exercise::Plank,
    ] {
        assert!(moves.contains(&e), "{e:?} is missing");
    }
}

#[test]
fn every_exercise_tells_you_how_long_to_rest() {
    for (e, s) in workout(Wed) {
        assert!((60..=180).contains(&s.rest_seconds), "{e:?}");
        assert!(s.low < s.high, "{e:?}");
    }
}

#[test]
fn walk_and_rest_days_have_no_strength_work() {
    assert!(workout(Tue).is_empty());
    assert!(workout(Sun).is_empty());
}

#[test]
fn first_workout_stays_at_the_starting_level() {
    assert_eq!(next_step(PUSH, &[]), NextStep::Same);
}

#[test]
fn top_reps_in_every_set_makes_it_harder() {
    assert_eq!(next_step(PUSH, &[did(&[8, 8, 8])]), NextStep::Harder);
}

#[test]
fn one_set_short_of_the_top_stays_the_same() {
    assert_eq!(next_step(PUSH, &[did(&[8, 8, 7])]), NextStep::Same);
}

#[test]
fn a_skipped_set_never_counts_as_ready_for_harder() {
    assert_eq!(next_step(PUSH, &[did(&[8, 8])]), NextStep::Same);
}

#[test]
fn one_bad_day_does_not_make_it_easier() {
    assert_eq!(
        next_step(PUSH, &[did(&[6, 6, 6]), did(&[5, 4, 3])]),
        NextStep::Same
    );
}

#[test]
fn two_bad_days_in_a_row_make_it_easier() {
    assert_eq!(
        next_step(PUSH, &[did(&[5, 4, 4]), did(&[5, 4, 3])]),
        NextStep::Easier
    );
}

#[test]
fn pain_stops_the_exercise_even_with_top_reps() {
    let hurt = Session {
        done: vec![8, 8, 8],
        pain: true,
    };
    assert_eq!(next_step(PUSH, &[hurt]), NextStep::Stop);
}

#[test]
fn walk_days_have_the_posture_routine() {
    for d in [Tue, Thu, Sat] {
        let moves: Vec<_> = posture_routine(d).iter().map(|(e, _)| *e).collect();
        assert_eq!(
            moves,
            [
                Exercise::FaceDownYRaise,
                Exercise::WallSlide,
                Exercise::ChinTuck
            ]
        );
    }
}

#[test]
fn strength_and_rest_days_have_no_posture_routine() {
    for d in [Mon, Wed, Fri, Sun] {
        assert!(posture_routine(d).is_empty(), "{d:?}");
    }
}

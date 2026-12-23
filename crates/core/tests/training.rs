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
        minimum: false,
    }
}

fn moves(w: Vec<(Exercise, Scheme)>) -> Vec<Exercise> {
    w.into_iter().map(|(e, _)| e).collect()
}

#[test]
fn trains_all_seven_days_without_the_same_muscles_twice_in_a_row() {
    for d in [Mon, Wed, Fri] {
        assert_eq!(day_kind(d), DayKind::Upper);
    }
    for d in [Tue, Thu, Sat] {
        assert_eq!(day_kind(d), DayKind::Legs);
    }
    assert_eq!(day_kind(Sun), DayKind::Easy);
}

#[test]
fn upper_day_moves() {
    use Exercise::*;
    assert_eq!(workout(Mon)[0], (PushUp, PUSH));
    assert_eq!(
        moves(workout(Mon)),
        [PushUp, BackpackRow, BackpackPress, Dand, BagCarry, Plank]
    );
}

#[test]
fn leg_day_moves() {
    use Exercise::*;
    assert_eq!(
        moves(workout(Tue)),
        [Baithak, BackpackDeadlift, SplitSquat, CalfRaise, SidePlank]
    );
}

#[test]
fn sunday_is_gentle_sun_salutations() {
    assert_eq!(moves(workout(Sun)), [Exercise::SunSalutation]);
}

#[test]
fn bad_day_minimum_is_one_set_of_the_first_two_moves() {
    use Exercise::*;
    assert_eq!(moves(minimum(Mon)), [PushUp, BackpackRow]);
    assert_eq!(moves(minimum(Tue)), [Baithak, BackpackDeadlift]);
    assert_eq!(moves(minimum(Sun)), [SunSalutation]);
    for d in [Mon, Tue, Sun] {
        assert!(minimum(d).iter().all(|(_, s)| s.sets == 1), "{d:?}");
    }
}

#[test]
fn minimum_days_never_change_the_level() {
    let easy_day = |reps| Session {
        minimum: true,
        ..did(&[reps])
    };
    assert_eq!(next_step(PUSH, &[easy_day(3), easy_day(3)]), NextStep::Same);
    assert_eq!(
        next_step(PUSH, &[did(&[8, 8, 8]), easy_day(5)]),
        NextStep::Harder
    );
}

#[test]
fn pain_on_a_minimum_day_still_stops_the_exercise() {
    let hurt = Session {
        pain: true,
        minimum: true,
        ..did(&[5])
    };
    assert_eq!(next_step(PUSH, &[hurt]), NextStep::Stop);
}

#[test]
fn every_exercise_tells_you_how_long_to_rest() {
    for (e, s) in [Wed, Thu, Sun].into_iter().flat_map(workout) {
        assert!((60..=180).contains(&s.rest_seconds), "{e:?}");
        assert!(s.low < s.high, "{e:?}");
    }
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
        minimum: false,
    };
    assert_eq!(next_step(PUSH, &[hurt]), NextStep::Stop);
}

#[test]
fn leg_days_have_the_posture_routine() {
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
fn other_days_have_no_posture_routine() {
    for d in [Mon, Wed, Fri, Sun] {
        assert!(posture_routine(d).is_empty(), "{d:?}");
    }
}

#[test]
fn level_climbs_after_top_sets_and_starts_counting_again() {
    assert_eq!(level(Exercise::PushUp, PUSH, &[]), 0);
    assert_eq!(level(Exercise::PushUp, PUSH, &[did(&[8, 8, 8])]), 1);
    assert_eq!(
        level(Exercise::PushUp, PUSH, &[did(&[8, 8, 8]), did(&[5, 5, 5])]),
        1
    );
    assert_eq!(
        level(Exercise::PushUp, PUSH, &[did(&[8, 8, 8]), did(&[8, 8, 8])]),
        2
    );
}

#[test]
fn level_drops_after_two_short_days_but_never_below_the_start() {
    let short = || did(&[4, 4, 3]);
    assert_eq!(
        level(Exercise::PushUp, PUSH, &[did(&[8, 8, 8]), short(), short()]),
        0
    );
    assert_eq!(
        level(Exercise::PushUp, PUSH, &[short(), short(), short()]),
        0
    );
}

#[test]
fn a_painful_day_never_raises_the_level() {
    let hurt = Session {
        pain: true,
        ..did(&[8, 8, 8])
    };
    assert_eq!(level(Exercise::PushUp, PUSH, &[hurt]), 0);
}

#[test]
fn a_level_stops_at_the_top_so_one_drop_is_always_felt() {
    let mut history: Vec<Session> = (0..9).map(|_| did(&[8, 8, 8])).collect();
    assert_eq!(level(Exercise::PushUp, PUSH, &history), 3);
    history.push(did(&[4, 4, 3]));
    history.push(did(&[4, 4, 3]));
    assert_eq!(level(Exercise::PushUp, PUSH, &history), 2);
}

use godzilla_core::review::next;

#[test]
fn a_known_mistake_comes_back_after_1_then_3_then_7_days() {
    assert_eq!(next(0, true), Some((1, 3)));
    assert_eq!(next(1, true), Some((2, 7)));
}

#[test]
fn knowing_it_after_the_last_gap_means_it_is_learned() {
    assert_eq!(next(2, true), None);
    assert_eq!(next(9, true), None);
}

#[test]
fn forgetting_starts_again_tomorrow() {
    for step in 0..=3 {
        assert_eq!(next(step, false), Some((0, 1)));
    }
}

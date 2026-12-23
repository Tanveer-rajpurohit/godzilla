/// A calendar day, counted in days since 1970-01-01 (a Thursday).
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct Day(pub i32);

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Weekday {
    Mon,
    Tue,
    Wed,
    Thu,
    Fri,
    Sat,
    Sun,
}

impl Day {
    pub fn weekday(self) -> Weekday {
        todo!("G1")
    }

    /// Days left until `target`. Zero once the date has passed.
    pub fn days_until(self, _target: Day) -> u32 {
        todo!("G7")
    }
}

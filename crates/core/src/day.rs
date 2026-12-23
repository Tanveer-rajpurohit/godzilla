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
        use Weekday::*;
        const WEEK: [Weekday; 7] = [Mon, Tue, Wed, Thu, Fri, Sat, Sun];
        // Day 0 was a Thursday, the fourth day of the week.
        WEEK[(i64::from(self.0) + 3).rem_euclid(7) as usize]
    }

    /// Days left until `target`. Zero once the date has passed.
    pub fn days_until(self, target: Day) -> u32 {
        (i64::from(target.0) - i64::from(self.0)).max(0) as u32
    }
}

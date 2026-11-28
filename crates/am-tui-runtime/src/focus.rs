//! Focus: which of the app's panes takes keys, cycled in a fixed order and set by a click.

/// The panes that can hold focus, in their cycle order, and the one that has it.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FocusRing<F> {
    order: Vec<F>,
    at: usize,
}

impl<F: Copy + Eq> FocusRing<F> {
    /// A ring over `order`, the first focused; `first` alone when `order` is empty.
    #[must_use]
    pub fn new(first: F, order: &[F]) -> FocusRing<F> {
        let mut order = order.to_vec();
        if !order.contains(&first) {
            order.insert(0, first);
        }
        let at = order.iter().position(|f| *f == first).unwrap_or(0);
        FocusRing { order, at }
    }

    #[must_use]
    pub fn current(&self) -> F {
        self.order[self.at]
    }

    #[must_use]
    pub fn is(&self, f: F) -> bool {
        self.current() == f
    }

    /// Focus `f`; false when it is not in the ring (a hidden column).
    pub fn set(&mut self, f: F) -> bool {
        match self.order.iter().position(|x| *x == f) {
            Some(i) => {
                self.at = i;
                true
            }
            None => false,
        }
    }

    pub fn forward(&mut self) -> F {
        self.at = (self.at + 1) % self.order.len();
        self.current()
    }

    pub fn back(&mut self) -> F {
        self.at = (self.at + self.order.len() - 1) % self.order.len();
        self.current()
    }

    /// A new order (a column hidden or shown); focus stays where it was when it can, else goes to `fallback`.
    pub fn reorder(&mut self, order: &[F], fallback: F) {
        let keep = self.current();
        *self = FocusRing::new(fallback, order);
        self.set(keep);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[derive(Debug, Clone, Copy, PartialEq, Eq)]
    enum Col {
        Left,
        Centre,
        Right,
    }

    #[test]
    fn it_cycles_and_follows_clicks() {
        let mut f = FocusRing::new(Col::Centre, &[Col::Left, Col::Centre, Col::Right]);
        assert!(f.is(Col::Centre));
        assert_eq!(f.forward(), Col::Right);
        assert_eq!(f.forward(), Col::Left);
        assert_eq!(f.back(), Col::Right);
        assert!(f.set(Col::Left));
        f.reorder(&[Col::Centre, Col::Right], Col::Centre);
        assert!(f.is(Col::Centre));
        assert!(!f.set(Col::Left));
        f.set(Col::Right);
        f.reorder(&[Col::Left, Col::Centre, Col::Right], Col::Centre);
        assert!(f.is(Col::Right));
    }
}

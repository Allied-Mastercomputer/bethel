//! The layer stack over the screen: floats, pickers, confirms, hints. Input goes top-down; at most one modal layer
//! is on the stack, so pushing a second modal replaces the first, and non-modal layers (a toast, a hint) sit beside it.

/// What sits on the stack.
pub trait Layer {
    /// A modal layer takes every input while it is up.
    fn modal(&self) -> bool;
}

/// A layer's or a view's answer to an input.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Handled {
    Consumed,
    Ignored,
}

/// The stack, bottom first.
#[derive(Debug, Clone)]
pub struct Layers<L> {
    stack: Vec<L>,
}

impl<L> Default for Layers<L> {
    fn default() -> Layers<L> {
        Layers { stack: Vec::new() }
    }
}

impl<L: Layer> Layers<L> {
    #[must_use]
    pub fn new() -> Layers<L> {
        Layers::default()
    }

    /// Put `layer` on top; a modal one replaces the modal already up, which is returned.
    pub fn push(&mut self, layer: L) -> Option<L> {
        let old =
            if layer.modal() { self.stack.iter().position(Layer::modal).map(|i| self.stack.remove(i)) } else { None };
        self.stack.push(layer);
        old
    }

    /// Take the top layer off.
    pub fn pop(&mut self) -> Option<L> {
        self.stack.pop()
    }

    /// Take the modal layer off, wherever it sits.
    pub fn pop_modal(&mut self) -> Option<L> {
        self.stack.iter().position(Layer::modal).map(|i| self.stack.remove(i))
    }

    #[must_use]
    pub fn modal(&self) -> Option<&L> {
        self.stack.iter().find(|l| l.modal())
    }

    pub fn modal_mut(&mut self) -> Option<&mut L> {
        self.stack.iter_mut().find(|l| l.modal())
    }

    /// Top first.
    pub fn top_down(&self) -> impl Iterator<Item = &L> {
        self.stack.iter().rev()
    }

    /// Bottom first, the order to draw them in.
    pub fn bottom_up(&self) -> impl Iterator<Item = &L> {
        self.stack.iter()
    }

    pub fn retain(&mut self, keep: impl FnMut(&L) -> bool) {
        self.stack.retain(keep);
    }

    #[must_use]
    pub fn is_empty(&self) -> bool {
        self.stack.is_empty()
    }

    #[must_use]
    pub fn len(&self) -> usize {
        self.stack.len()
    }

    /// Offer an input to the layers top-down until one takes it. A modal layer takes it whether or not it acts on it,
    /// so nothing under a modal sees input; `Ignored` means the view under the stack may have it.
    pub fn route(&mut self, mut offer: impl FnMut(&mut L) -> Handled) -> Handled {
        for layer in self.stack.iter_mut().rev() {
            let modal = layer.modal();
            if offer(layer) == Handled::Consumed || modal {
                return Handled::Consumed;
            }
        }
        Handled::Ignored
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[derive(Debug, Clone, PartialEq, Eq)]
    enum L {
        Confirm(&'static str),
        Picker,
        Toast(u8),
    }

    impl Layer for L {
        fn modal(&self) -> bool {
            !matches!(self, L::Toast(_))
        }
    }

    #[test]
    fn one_modal_at_a_time_beside_the_rest() {
        let mut s = Layers::new();
        s.push(L::Toast(1));
        assert_eq!(s.push(L::Picker), None);
        s.push(L::Toast(2));
        assert_eq!(s.push(L::Confirm("quit")), Some(L::Picker));
        assert_eq!(s.top_down().cloned().collect::<Vec<_>>(), vec![L::Confirm("quit"), L::Toast(2), L::Toast(1)]);
        assert_eq!(s.modal(), Some(&L::Confirm("quit")));
        assert_eq!(s.pop_modal(), Some(L::Confirm("quit")));
        assert!(s.modal().is_none());
        assert_eq!(s.len(), 2);
        s.retain(|l| *l != L::Toast(1));
        assert_eq!(s.pop(), Some(L::Toast(2)));
        assert!(s.is_empty());
    }

    #[test]
    fn a_modal_swallows_input_and_toasts_let_it_through() {
        let mut s = Layers::new();
        s.push(L::Toast(1));
        let mut seen = Vec::new();
        assert_eq!(
            s.route(|l| {
                seen.push(l.clone());
                Handled::Ignored
            }),
            Handled::Ignored
        );
        s.push(L::Picker);
        s.push(L::Toast(2));
        seen.clear();
        assert_eq!(
            s.route(|l| {
                seen.push(l.clone());
                Handled::Ignored
            }),
            Handled::Consumed
        );
        assert_eq!(seen, vec![L::Toast(2), L::Picker]);
        seen.clear();
        assert_eq!(
            s.route(|l| {
                seen.push(l.clone());
                if *l == L::Toast(2) {
                    Handled::Consumed
                } else {
                    Handled::Ignored
                }
            }),
            Handled::Consumed
        );
        assert_eq!(seen, vec![L::Toast(2)]);
    }
}

//! Effects: what `update` asks of the outside world, as data. An executor runs each one off the loop and sends its
//! outcome back as a message, so the loop itself never waits on IO.

use std::sync::mpsc::Sender;
use std::sync::Arc;

use crate::runtime::Msg;

/// Where an effect's outcome goes: the loop's channel.
#[derive(Debug)]
pub struct Done<O> {
    tx: Sender<Msg<O>>,
}

impl<O> Done<O> {
    pub(crate) fn new(tx: Sender<Msg<O>>) -> Done<O> {
        Done { tx }
    }

    /// Hand the outcome to the loop; dropped quietly when the loop has ended.
    pub fn send(self, outcome: O) {
        let _ = self.tx.send(Msg::Done(outcome));
    }
}

/// Runs effects.
pub trait Executor<E, O> {
    fn run(&mut self, effect: E, done: Done<O>);
}

/// One worker thread per effect, running `work`.
#[derive(Debug)]
pub struct Threads<F> {
    work: Arc<F>,
}

impl<F> Threads<F> {
    #[must_use]
    pub fn new(work: F) -> Threads<F> {
        Threads { work: Arc::new(work) }
    }
}

impl<E, O, F> Executor<E, O> for Threads<F>
where
    E: Send + 'static,
    O: Send + 'static,
    F: Fn(E) -> O + Send + Sync + 'static,
{
    fn run(&mut self, effect: E, done: Done<O>) {
        let work = Arc::clone(&self.work);
        std::thread::spawn(move || done.send(work(effect)));
    }
}

/// Runs each effect at once on the loop's thread: for tests, where the outcome arrives with the next pump.
#[derive(Debug)]
pub struct Inline<F> {
    work: F,
}

impl<F> Inline<F> {
    #[must_use]
    pub fn new(work: F) -> Inline<F> {
        Inline { work }
    }
}

impl<E, O, F: FnMut(E) -> O> Executor<E, O> for Inline<F> {
    fn run(&mut self, effect: E, done: Done<O>) {
        done.send((self.work)(effect));
    }
}

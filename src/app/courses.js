  // ---------- Courses (found from course codes in your mail) ----------
  var courseEdits = store.get('sm-courses', { added: [], removed: [], map: {} });
  function saveCourses() { store.set('sm-courses', courseEdits); }
  function courseFor(m) {
    if (courseEdits.map[m.id]) return courseEdits.removed.indexOf(courseEdits.map[m.id]) >= 0 ? '' : courseEdits.map[m.id];
    var c = courseOf(m);
    return c && courseEdits.removed.indexOf(c) < 0 ? c : '';
  }
  function courseList() {
    var by = {};
    visibleMail().forEach(function (m) {
      var c = courseFor(m);
      if (!c) return;
      if (!by[c]) by[c] = { name: c, mails: [] };
      by[c].mails.push(m);
    });
    courseEdits.added.forEach(function (c) { if (courseEdits.removed.indexOf(c) < 0 && !by[c]) by[c] = { name: c, mails: [] }; });
    return Object.keys(by).map(function (k) { by[k].mails.sort(byNewest); return by[k]; })
      .sort(function (a, b) { return (b.mails[0] ? new Date(b.mails[0].date) : 0) - (a.mails[0] ? new Date(a.mails[0].date) : 0) || a.name.localeCompare(b.name); });
  }
  function syncCourse(name) {
    var words = name.toLowerCase().split(/\s+/).filter(function (w) { return w.length > 2; });
    var n = 0;
    visibleMail().forEach(function (m) {
      if (courseEdits.map[m.id]) return;
      var t = (m.subject + ' ' + m.snippet).toLowerCase();
      if (t.indexOf(name.toLowerCase()) >= 0 || (words.length > 1 && words.every(function (w) { return t.indexOf(w) >= 0; }))) { courseEdits.map[m.id] = name; n++; }
    });
    saveCourses();
    return n;
  }


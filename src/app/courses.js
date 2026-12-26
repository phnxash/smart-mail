  // ---------- Courses (found from course codes in your mail) ----------
  var courseEdits = store.get('sm-courses', { added: [], removed: [], map: {} });
  // One name for a course code, however it is typed: "ECE 201", "ece-201" and "ece201" are all ECE201.
  function courseName(t) {
    t = String(t || '').replace(/\s+/g, ' ').trim();
    var c = /^([a-z]{2,4})[\s-]?(\d{3,4}[a-z]?)$/i.exec(t);
    return c ? (c[1] + c[2]).toUpperCase() : t;
  }
  courseEdits.added = courseEdits.added.map(courseName).filter(function (c, i, all) { return all.findIndex(function (x) { return x.toLowerCase() === c.toLowerCase(); }) === i; });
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
      var code = /^([A-Z]{2,4})(\d{3,4}[A-Z]?)$/.exec(name);
      if (t.indexOf(name.toLowerCase()) >= 0 || (code && new RegExp('\\b' + code[1] + '[\\s-]?' + code[2] + '\\b', 'i').test(t)) || (words.length > 1 && words.every(function (w) { return t.indexOf(w) >= 0; }))) { courseEdits.map[m.id] = name; n++; }
    });
    saveCourses();
    return n;
  }


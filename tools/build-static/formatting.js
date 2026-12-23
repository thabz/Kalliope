// Use poetname.js:poetNameString instead when node.js uses modules
import { formatTitleAndYear } from '../../common/dates.js';

const poetName = poet => {
  if (poet == null) {
    throw 'poetName called with null poet';
  }
  const { name } = poet;
  const { firstname, lastname } = name;
  let namePart;
  if (lastname) {
    if (firstname) {
      namePart = `${firstname} ${lastname}`;
    } else {
      namePart = lastname;
    }
  } else {
    namePart = firstname;
  }
  return namePart;
};

// Use workname.js: workTitleString instead when node.js uses modules
const workName = work => {
  const { title, year } = work;
  return formatTitleAndYear(title, year);
};

const workLinkName = work => {
  const { linktitle, year } = work;
  return formatTitleAndYear(linktitle, year);
};

export {
  poetName,
  workName,
  workLinkName,
};

// Compact publication attribution for virtual contributor tables of contents.
const publicationHeading = work => {
  const title = workName(work);
  const bibliography = work.sources?.default?.bibliography;
  const joinNames = people => {
    const names = people.map(person => person.name).filter(name => typeof name === 'string' && name.trim().length > 0);
    return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} og ${names.at(-1)}`;
  };
  const authors = joinNames(bibliography?.authors ?? []);
  if (authors.length > 0) {
    return `${authors}: ${title}`;
  }
  const editors = bibliography?.editors ?? [];
  const groups = [];
  editors.forEach(editor => {
    const label = editor.type === 'editor' ? 'red. af' : 'udg. af';
    const last = groups.at(-1);
    if (last?.label === label) {
      last.people.push(editor);
    } else {
      groups.push({ label, people: [editor] });
    }
  });
  return title + groups.map(group => {
    const names = joinNames(group.people);
    return names.length > 0 ? `, ${group.label} ${names}` : '';
  }).join('');
};

export { publicationHeading };

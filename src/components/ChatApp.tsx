/**
 * Main authenticated shell that loads contacts, selects conversations, and hosts the chat view.
 */
import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import Chat from "./Chat";
import { useSession } from "../context/useSession";
import { contactAvatars } from "../data/contacts";
import { getUserProfile, getUsers } from "../services/api";

const ChatApp = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { currentUser, logout } = useSession();
  const contactName = searchParams.get("chat");
  const [knownUsers, setKnownUsers] = useState<string[]>([]);
  const [newContact, setNewContact] = useState("");

  useEffect(() => {
    let cancelled = false;

    const syncUsers = async () => {
      if (!currentUser) return;

      try {
        await getUserProfile(currentUser);
        const users = await getUsers();
        if (cancelled) return;

        const nextUsers = users
          .map((profile) => profile.name)
          .filter((name) => name !== currentUser);

        setKnownUsers(nextUsers);

        if (!contactName && nextUsers.length > 0) {
          setSearchParams({ chat: nextUsers[0] });
        }
      } catch (error) {
        console.error("Failed to load users", error);
      }
    };

    syncUsers();
    const interval = window.setInterval(syncUsers, 4000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [contactName, currentUser, setSearchParams]);

  const handleContactClick = (name: string) => {
    setSearchParams({ chat: name });
  };

  const handleAddContact = async () => {
    const username = newContact.trim().toLowerCase();
    if (!username || username === currentUser) return;

    try {
      await getUserProfile(username);
      setKnownUsers((prev) => (prev.includes(username) ? prev : [...prev, username]));
      setSearchParams({ chat: username });
      setNewContact("");
    } catch (error) {
      console.error("Failed to add contact", error);
    }
  };

  const visibleContacts = useMemo(() => {
    const list = contactName && !knownUsers.includes(contactName) ? [...knownUsers, contactName] : knownUsers;
    return list.sort((a, b) => a.localeCompare(b));
  }, [knownUsers, contactName]);

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="chat-app-layout">
      <div className="sidebar">
        <h2>Contacts</h2>
        <p className="sidebar-user">You: {currentUser}</p>
        <div className="add-contact-row">
          <input
            type="text"
            value={newContact}
            placeholder="Add username"
            onChange={(e) => setNewContact(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAddContact()}
          />
          <button onClick={handleAddContact}>Add</button>
        </div>
        <ul>
          {visibleContacts.map((name) => (
            <li key={name}>
              <button
                onClick={() => handleContactClick(name)}
                className={contactName === name ? "active" : ""}
              >
                {name}
              </button>
            </li>
          ))}
        </ul>

        <button className="sidebar-logout" onClick={() => void logout()}>
          Switch User
        </button>
      </div>

      <div className="chat-panel">
        <div className="chat-header">
          <div className="contact-info">
            <img
              src={contactAvatars[contactName ?? ""] || "/Avatars/default.png"}
              alt="Avatar"
              className="contact-avatar"
            />
            <span className="contact-name">{contactName ?? "Select contact"}</span>
          </div>
          <button className="settings-button" onClick={() => navigate("/settings")}>
            <svg xmlns="http://www.w3.org/2000/svg" width="25" height="25" fill="currentColor" viewBox="0 0 16 16">
              <path d="M8 4.754a3.246 3.246 0 1 0 0 6.492 3.246 3.246 0 0 0 0-6.492M5.754 8a2.246 2.246 0 1 1 4.492 0 2.246 2.246 0 0 1-4.492 0" />
              <path d="M9.796 1.343c-.527-1.79-3.065-1.79-3.592 0l-.094.319a.873.873 0 0 1-1.255.52l-.292-.16c-1.64-.892-3.433.902-2.54 2.541l.159.292a.873.873 0 0 1-.52 1.255l-.319.094c-1.79.527-1.79 3.065 0 3.592l.319.094a.873.873 0 0 1 .52 1.255l-.16.292c-.892 1.64.901 3.434 2.541 2.54l.292-.159a.873.873 0 0 1 1.255.52l.094.319c.527 1.79 3.065 1.79 3.592 0l.094-.319a.873.873 0 0 1 1.255-.52l.292.16c1.64.893 3.434-.902 2.54-2.541l-.159-.292a.873.873 0 0 1 .52-1.255l.319-.094c1.79-.527 1.79-3.065 0-3.592l-.319-.094a.873.873 0 0 1-.52-1.255l.16-.292c.893-1.64-.902-3.433-2.541-2.54l-.292.159a.873.873 0 0 1-1.255-.52zm-2.633.283c.246-.835 1.428-.835 1.674 0l.094.319a1.873 1.873 0 0 0 2.693 1.115l.291-.16c.764-.415 1.6.42 1.184 1.185l-.159.292a1.873 1.873 0 0 0 1.116 2.692l.318.094c.835.246.835 1.428 0 1.674l-.319.094a1.873 1.873 0 0 0-1.115 2.693l.16.291c.415.764-.42 1.6-1.185 1.184l-.291-.159a1.873 1.873 0 0 0-2.693 1.116l-.094.318c-.246.835-1.428.835-1.674 0l-.094-.319a1.873 1.873 0 0 0-2.692-1.115l-.292.16c-.764.415-1.6-.42-1.184-1.185l.159-.291A1.873 1.873 0 0 0 1.945 8.93l-.319-.094c-.835-.246-.835-1.428 0-1.674l.319-.094A1.873 1.873 0 0 0 3.06 4.377l-.16-.292c-.415-.764.42-1.6 1.185-1.184l.292.159a1.873 1.873 0 0 0 2.692-1.115z" />
            </svg>
          </button>
        </div>

        {!contactName ? <div>Select a contact</div> : <Chat myName={currentUser} contactName={contactName} />}
      </div>
    </div>
  );
};

export default ChatApp;

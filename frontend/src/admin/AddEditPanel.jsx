import './addEditPanel.css';

export default function AddEditPanel({ addDesign, setAddDesign }) {

    const handleRemoveDesign = (index) => {
        const temp = addDesign.filter((item, i) => i !== index);
        setAddDesign(temp);
    };

    const handleClearAll = () => {
        const agree = confirm('Do you want to clear all!');
        if (agree) setAddDesign([]);
    };

    return (
        <div className="add-design-to-editpanel-main-box">
            {addDesign.map((item, index) => (
                <div key={index} className="queue-item-card">
                    <div className="add-design0image-box">
                        <img src={item.url} alt={item.designName || 'Selected design'} />
                    </div>
                    <div className="add-design-content-box">
                        <p>Design <span>{item.designName}</span></p>
                        <p>Price <span>Rs. {Number(item.price).toLocaleString()}</span></p>
                        <p>Category <span>{item.designType}</span></p>
                        <p>Banner <span>{item.designBanner}</span></p>
                    </div>
                    <div className="remove-btn-box">
                        <button type="button" onClick={() => handleRemoveDesign(index)}>Remove</button>
                    </div>
                </div>
            ))}

            <div className="horizontal-line-box">
                <hr className="edit-panel-line" />
            </div>

            <div className="btn-box">
                <button type="button" className="clr-btn" onClick={handleClearAll}>Clear All</button>
                <button type="button" className="submit-btn">Save All</button>
            </div>
        </div>
    );
}
